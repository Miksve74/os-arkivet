/* Presentation only; retain the article nodes and their event listeners. */
(() => {
  const viewLabels={oddBookView:'Uppslagsverk',oddTimelineView:'Historisk tidslinje',oddSwedenView:'Svenska medaljer'};
  for(const [id,label] of Object.entries(viewLabels)){
    const button=document.getElementById(id);
    if(button)button.textContent=label;
  }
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
    media.append(originalFigure);
    article.prepend(head,media);
  }
  document.documentElement.classList.add('heritage-edition');
})();
