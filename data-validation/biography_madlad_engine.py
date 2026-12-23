"""MADLAD translation using Nextcloud's int8 CTranslate2 conversion on CPU."""
import os
import hashlib
import tempfile
import functools
import requests
from pathlib import Path
MODEL="Nextcloud-AI/madlad400-3b-mt-ct2-int8"
REVISION="aa32bbd" # public model commit shown in model repository
_engine=None
_failure=None
@functools.lru_cache(maxsize=1)
def engine():
    global _engine
    if _engine is None:
        from huggingface_hub import HfApi
        from transformers import T5TokenizerFast
        import ctranslate2
        info=HfApi().model_info(MODEL,revision=REVISION,files_metadata=True)
        assert info.sha.startswith(REVISION), info.sha
        root=Path(tempfile.mkdtemp(prefix="madlad-"))
        for file in info.siblings:
            name=file.rfilename
            if "/" in name or not (name.endswith(".json") or name in ("model.bin","spiece.model")):continue
            print("Downloading",name,flush=True)
            with requests.get(f"https://huggingface.co/{MODEL}/resolve/{info.sha}/{name}?download=true",stream=True,timeout=(30,120)) as response:
                response.raise_for_status()
                digest=hashlib.sha256()
                with (root/name).open("wb") as target:
                    for chunk in response.iter_content(2**20):
                        target.write(chunk);digest.update(chunk)
                if file.size is not None and (root/name).stat().st_size != file.size:raise ValueError("File size mismatch: "+name)
                if file.lfs and digest.hexdigest()!=file.lfs.sha256:raise ValueError("LFS checksum mismatch: "+name)
        tok=T5TokenizerFast.from_pretrained(str(root),local_files_only=True)
        translator=ctranslate2.Translator(str(root),device="cpu",compute_type="int8",intra_threads=min(4,os.cpu_count() or 1))
        print("MADLAD exact revision:",info.sha,flush=True)
        _engine=(tok,translator)
    return _engine
def translate(source,lang):
    global _failure
    if _failure is not None:raise RuntimeError(_failure)
    try:tok,model=engine()
    except Exception as e:
        _failure=str(e)
        raise
    tokens=tok.convert_ids_to_tokens(tok.encode("<2sv> "+source))
    if len(tokens)>400:raise ValueError("Source exceeds test token budget")
    result=model.translate_batch([tokens],beam_size=4,max_decoding_length=500,return_end_token=True)[0].hypotheses[0]
    if len(result)>=500 or not result or result[-1]!=tok.eos_token:raise ValueError("Empty or incomplete output")
    value=tok.decode(tok.convert_tokens_to_ids(result),skip_special_tokens=True).strip()
    if not value:raise ValueError("Empty output")
    return value
