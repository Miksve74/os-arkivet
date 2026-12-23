"""MADLAD translation using Nextcloud's int8 CTranslate2 conversion on CPU."""
import os
from pathlib import Path
MODEL="Nextcloud-AI/madlad400-3b-mt-ct2-int8"
REVISION="aa32bbd" # public model commit shown in model repository
_engine=None
def engine():
    global _engine
    if _engine is None:
        from huggingface_hub import HfApi,snapshot_download
        from transformers import T5TokenizerFast
        import ctranslate2
        info=HfApi().model_info(MODEL,revision=REVISION)
        assert info.sha.startswith(REVISION), info.sha
        root=snapshot_download(MODEL,revision=info.sha,allow_patterns=["*.json","model.bin","spiece.model"])
        tok=T5TokenizerFast.from_pretrained(root,local_files_only=True)
        translator=ctranslate2.Translator(root,device="cpu",compute_type="int8",intra_threads=min(4,os.cpu_count() or 1))
        print("MADLAD exact revision:",info.sha,flush=True)
        _engine=(tok,translator)
    return _engine
def translate(source,lang):
    tok,model=engine()
    tokens=tok.convert_ids_to_tokens(tok.encode("<2sv> "+source))
    if len(tokens)>400:raise ValueError("Source exceeds test token budget")
    result=model.translate_batch([tokens],beam_size=4,max_decoding_length=500,return_end_token=True)[0].hypotheses[0]
    if len(result)>=500 or not result or result[-1]!=tok.eos_token:raise ValueError("Empty or incomplete output")
    value=tok.decode(tok.convert_tokens_to_ids(result),skip_special_tokens=True).strip()
    if not value:raise ValueError("Empty output")
    return value
