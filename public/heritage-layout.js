/* Presentation only; retain the article nodes and their event listeners. */
(() => {
  const illustrations={
  "Amerikansk fotboll – Los Angeles 1932": {
    "file": "american-football-1932.webp",
    "alt": "Historisk tolkning av amerikansk collegefotboll på en stadion på 1930-talet."
  },
  "Roque": {
    "file": "roque-1904.webp",
    "alt": "Historisk tolkning av roque på en hård spelplan vid sekelskiftet 1900."
  },
  "Repklättring": {
    "file": "rope-climbing-1896.webp",
    "alt": "Historisk tolkning av gymnastisk repklättring i Aten omkring 1896."
  },
  "Militärpatrull": {
    "file": "military-patrol-1924.webp",
    "alt": "Historisk tolkning av fyra skidåkare i en militärpatrull i Alperna på 1920-talet."
  },
  "Skidbalett": {
    "file": "ski-ballet-1988.webp",
    "alt": "Historisk tolkning av en koreograferad skidbalettuppvisning i slutet av 1980-talet."
  }
};
  const viewLabels={oddBookView:'Uppslagsverk',oddTimelineView:'Historisk tidslinje',oddSwedenView:'Svenska medaljer'};
  for(const [id,label] of Object.entries(viewLabels)){
    const button=document.getElementById(id);
    if(button)button.textContent=label;
  }
  // The searchable sport selector remains visible; expand the duplicate browse index on demand.
  const sportIndex=document.getElementById('sportIndex');
  if(sportIndex)sportIndex.open=false;
  for(const article of document.querySelectorAll('#entries article')){
    if(article.querySelector('.heritage-article-head'))continue;
    const copy=article.querySelector('.copy');
    const originalFigure=article.querySelector(':scope > figure');
    if(!copy||!originalFigure)continue;
    const head=document.createElement('div');
    head.className='heritage-article-head';
    for(const selector of ['.meta','.sport-tag','h2','.history-save','.years','.quality-mark','.audit-mark']){
      const node=copy.querySelector(':scope > '+selector);
      if(node)head.append(node);
    }
    const media=document.createElement('div');
    media.className='heritage-media';
    const title=head.querySelector('h2')?.textContent.trim();
    const art=Object.prototype.hasOwnProperty.call(illustrations,title)?illustrations[title]:null;
    if(art){
      const fig=document.createElement('figure');
      fig.className='heritage-illustration';
      const img=document.createElement('img');
      img.alt=art.alt;
      img.loading='lazy';
      img.decoding='async';
      img.width=1200;
      img.height=750;
      img.src='./heritage-illustrations/'+art.file;
      const caption=document.createElement('figcaption');
      caption.textContent='AI-genererad historisk illustration · inte ett arkivfoto.';
      fig.append(img,caption);
      media.append(fig);
      // The original figure and all gallery controls, source credits and captions are retained.
      const archival=article.dataset.photo!=='pending';
      if(archival){
        const archive=document.createElement('div');
        archive.className='heritage-archive';
        const label=document.createElement('p');
        label.className='heritage-archive-heading';
        label.textContent='Ur det historiska arkivet';
        archive.append(label,originalFigure);
        media.append(archive);
      }else{
        const details=document.createElement('details');
        details.className='heritage-original-art';
        const label=document.createElement('summary');
        label.textContent='Tidigare illustration och bildstatus';
        details.append(label,originalFigure);
        media.append(details);
      }
      img.addEventListener('error',()=>{
        fig.remove();
        if(!archival){
          media.append(originalFigure);
          media.querySelector('.heritage-original-art')?.remove();
        }
      },{once:true});
    }else media.append(originalFigure);
    article.prepend(head,media);
  }
  document.documentElement.classList.add('heritage-edition');
})();
