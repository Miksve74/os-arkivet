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
  },
  "Dragkamp": {
    "file": "tug-of-war-1912.webp",
    "alt": "Historisk tolkning av olympisk dragkamp på en sandbana omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Krocket": {
    "file": "croquet-1900.webp",
    "alt": "Historisk tolkning av krocket på en gräsbana omkring år 1900.",
    "width": 1200,
    "height": 800
  },
  "Längddykning": {
    "file": "plunge-for-distance-1904.webp",
    "alt": "Historisk tolkning av längddykning, där simmaren glider stilla fram efter dyket.",
    "width": 1200,
    "height": 800
  },
  "Polo": {
    "file": "polo-1936.webp",
    "alt": "Historisk tolkning av hästpolo med tidstypisk utrustning omkring 1936.",
    "width": 1200,
    "height": 800
  },
  "Hindersimning": {
    "file": "obstacle-swimming-1900.webp",
    "alt": "Historisk tolkning av hindersimning på Seine omkring år 1900, där en simmare passerar en båt.",
    "width": 1200,
    "height": 800
  },
  "Stående höjdhopp": {
    "file": "standing-high-jump-1908.webp",
    "alt": "Historisk tolkning av stående höjdhopp vid sekelskiftet 1900.",
    "width": 1200,
    "height": 800
  },
  "Jeu de paume": {
    "file": "jeu-de-paume-1908.webp",
    "alt": "Historisk tolkning av jeu de paume på en inomhusbana omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Undervattenssimning": {
    "file": "underwater-swimming-1900.webp",
    "alt": "Historisk tolkning av undervattenssimning omkring 1900, sedd genom en genomskärning av vattenytan.",
    "width": 1200,
    "height": 800
  },
  "Motorbåtsracing": {
    "file": "motorboat-racing-1908.webp",
    "alt": "Historisk tolkning av en tidig motorbåt under ett lopp omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Racquets (rackets)": {
    "file": "racquets-1908.webp",
    "alt": "Historisk tolkning av racquets på en stor inomhusbana omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Baskisk pelota": {
    "file": "basque-pelota-1900.webp",
    "alt": "Historisk tolkning av baskisk pelota med cesta omkring år 1900, som visar sporten snarare än en OS-match.",
    "width": 1200,
    "height": 800
  },
  "Stående längdhopp": {
    "file": "standing-long-jump-1904.webp",
    "alt": "Historisk tolkning av ett stående längdhopp omkring 1904.",
    "width": 1200,
    "height": 800
  },
  "Stående tresteg": {
    "file": "standing-triple-jump-1904.webp",
    "alt": "Historisk tolkning av ett av de stående hoppen i trestegsgrenen omkring 1904.",
    "width": 1200,
    "height": 800
  },
  "Spjutkastning med båda händerna": {
    "file": "spjutkastning-bada-hander.webp",
    "alt": "En friidrottare förbereder ett spjutkast med vänster hand på en tidstypisk tävlingsarena.",
    "width": 1200,
    "height": 800
  },
  "Diskuskastning med båda händerna": {
    "file": "diskuskastning-bada-hander.webp",
    "alt": "En diskuskastare med diskusen i vänster hand i en kastcirkel omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Kulstötning med båda händerna": {
    "file": "kulstotning-bada-hander.webp",
    "alt": "En kulstötare håller kulan vid vänster sida av halsen inför en stöt omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Klubbsvingning": {
    "file": "klubbsvingning.webp",
    "alt": "En gymnast utför en övning med två träklubbor i en äldre gymnastiksal.",
    "width": 1200,
    "height": 800
  },
  "Tandemsprint": {
    "file": "tandemsprint.webp",
    "alt": "Två cyklister trampar gemensamt på en tandemcykel på en äldre velodrom.",
    "width": 1200,
    "height": 800
  },
  "Höjdhopp till häst": {
    "file": "hojdhopp-till-hast.webp",
    "alt": "En häst och ryttare hoppar över ett högt hinder på en ridbana omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Längdhopp till häst": {
    "file": "langdhopp-till-hast.webp",
    "alt": "En häst och ryttare hoppar över ett brett vattenhinder omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Specialfigurer på skridskor": {
    "file": "specialfigurer-skridskor.webp",
    "alt": "En konståkare tecknar kurvor i isen med skridskoskäret i en ishall omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Konstsim – solo": {
    "file": "konstsim-solo.webp",
    "alt": "En ensam konstsimmare utför en armrörelse i en bassäng i 1980-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Olympiska konsttävlingar": {
    "file": "olympiska-konsttavlingar.webp",
    "alt": "En jury bedömer idrottsmåleri och en modell av en idrottsarena i ett 1930-talsgalleri.",
    "width": 1200,
    "height": 800
  },
  "Speedskiing": {
    "file": "speedskiing.webp",
    "alt": "En skidåkare i aerodynamisk dräkt och hjälm åker rakt nedför en brant snösluttning.",
    "width": 1200,
    "height": 800
  },
  "400 meter bröstsim": {
    "file": "400-meter-brostsim.webp",
    "alt": "Bröstsimmare tävlar i en utomhusbassäng i början av 1900-talet.",
    "width": 1200,
    "height": 800
  },
  "200 meter lagsimning": {
    "file": "200-meter-lagsimning.webp",
    "alt": "Simmare tävlar individuellt i en vattenbana i Seine omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Cykling i tolv timmar": {
    "file": "cykling-tolv-timmar.webp",
    "alt": "Två uthållighetscyklister kämpar i regnet på en äldre velodrom.",
    "width": 1200,
    "height": 800
  },
  "100 kilometer bancykling": {
    "file": "100-km-bancykling.webp",
    "alt": "En rad bancyklister håller tempo på en velodrom i tidig 1900-talsstil.",
    "width": 1200,
    "height": 800
  },
  "50 kilometer bancykling": {
    "file": "50-km-bancykling.webp",
    "alt": "Bancyklister spurtar mot mållinjen på en velodrom i 1920-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt svenska systemet": {
    "file": "gymnastik-svenska-systemet.webp",
    "alt": "En gymnastiktrupp utför koordinerade armövningar på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt fria systemet": {
    "file": "gymnastik-fria-systemet.webp",
    "alt": "En gymnastiktrupp utför en gemensam utfallsrörelse med armarna utsträckta.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt europeiska systemet": {
    "file": "gymnastik-europeiska-systemet.webp",
    "alt": "Gymnaster övar på barr och häst enligt äldre redskapsgymnastik.",
    "width": 1200,
    "height": 800
  },
  "Terränglöpning – individuellt och lag": {
    "file": "terranglopning.webp",
    "alt": "Löpare springer i grupp längs en ojämn stig i 1920-talsstil.",
    "width": 1200,
    "height": 800
  },
  "60 meter löpning utomhus": {
    "file": "60-meter-lopning.webp",
    "alt": "Sprinters accelererar från start på en äldre utomhusbana.",
    "width": 1200,
    "height": 800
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
      img.width=art.width||1200;
      img.height=art.height||750;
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
