// Reviewed, rights-holder uploads only. The profile lookup must already have
// matched the archive ID, sport and NOC in verifiedTopProfile.
const interviews = Object.freeze({
  Q107257608: Object.freeze({"id":"hunter-armstrong-propulsion-swimming","type":"audio","title":"Hunter Armstrong om vägen till OS-guldet i Paris","source":"Propulsion Swimming Podcast · Acast","language":"Engelska","duration":"42 min","embed":"https://embed.acast.com/$/66202e65d611550012d896df/66d05cd8a0cc1fc5a93503fd?bgColor=0b1f3a&accentColor=F0F2F5","year":2024,"edition":"Paris 2024"}),
  Q96463632: Object.freeze({"id":"elle-armit-bread-and-better","type":"audio","title":"Elle Armit om OS-silvret i Paris och mental träning","source":"Bread And Better Podcast · Acast","language":"Engelska","duration":"47 min","embed":"https://embed.acast.com/$/6492d11040bbdd001152f116/66efea922325618a8b9b75d8?bgColor=0b1f3a&accentColor=F0F2F5","year":2024,"edition":"Paris 2024"}),
  Q65933961: Object.freeze({"id":"zac-stubblety-cook-good-humans","type":"audio","title":"Zac Stubblety-Cook om bröstsimsguldet i Tokyo och vägen dit","source":"Good Humans with Cooper Chapman · Acast","language":"Engelska","duration":"1 tim 22 min","embed":"https://embed.acast.com/$/f3e7b3be-7600-55a2-ab13-90336700cf18/65b1f0a348e34c0016c91cf0?bgColor=0b1f3a&accentColor=F0F2F5","year":2020,"edition":"Tokyo 2020"}),
  Q41103755: Object.freeze({"id":"noemie-fox-uninterrupted","type":"audio","title":"Noémie Fox om OS-guldet i Paris och sin egen väg inom kanot","source":"Uninterrupted · Australian Women’s Health · Acast","language":"Engelska","duration":"48 min","embed":"https://embed.acast.com/$/e19ddd59-6a7c-48ff-9422-4464825162c6/68d4d84e5f6bcc11290850e8?bgColor=0b1f3a&accentColor=F0F2F5","year":2024,"edition":"Paris 2024"}),
  Q956499: Object.freeze({"id":"tim-don-best-richard-parr","type":"audio","title":"Tim Don om Ironman-rekordet och vägen tillbaka efter olyckan","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/531ef903-04d7-4ba2-bae9-ac1df0f613fb?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q21005386: Object.freeze({"id":"kk-clark-best-richard-parr","type":"audio","title":"KK Clark om OS-guldet i Rio och vägen till landslaget","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"50 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/43f2cbd6-3a12-4b3d-997e-b2acc96c8e5e?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q203633: Object.freeze({"id":"ben-askren-best-richard-parr","type":"audio","title":"Ben Askren om brottningsbakgrunden, MMA och idrottskarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"31 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/04f6b718-f533-4dfb-8f22-a227aacd3ff7?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q107562832: Object.freeze({"id":"daniel-wiffen-propulsion-swimming","type":"audio","title":"Daniel Wiffen om OS-guldet på 800 meter och bronset i Paris","source":"Propulsion Swimming Podcast · Acast","language":"Engelska","duration":"38 min","embed":"https://embed.acast.com/$/66202e65d611550012d896df/66be6f0a4a224df83ac71f2f?bgColor=0b1f3a&accentColor=F0F2F5","year":2024,"edition":"Paris 2024"}),
  Q16208694: Object.freeze({"id":"tori-bowie-best-richard-parr","type":"audio","title":"Tori Bowie om OS-medaljerna i Rio och VM-guldet","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/bb44bc39-26c9-4be6-ac4a-33f2917e9285?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q465764: Object.freeze({"id":"gretchen-bleiler-best-richard-parr","type":"audio","title":"Gretchen Bleiler om OS-silvret, snowboard och klimatengagemang","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"39 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/c5689630-5b40-4e5f-a158-d93b8b566744?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q21064356: Object.freeze({"id":"kaleigh-gilchrist-best-richard-parr","type":"audio","title":"Kaleigh Gilchrist om OS-guldet i Rio, vattenpolo och surfing","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"26 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/0e04c3d2-b1af-4257-bd05-b06eac1f229f?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2155138: Object.freeze({"id":"guillaume-elmont-best-richard-parr","type":"audio","title":"Guillaume Elmont om judokarriären, VM-guldet och idrottspsykologi","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/d22ff2c7-fbbe-45b5-bb8c-7b40ef5f317e?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q441133: Object.freeze({"id":"lucinda-fredericks-best-richard-parr","type":"audio","title":"Lucinda Fredericks om fälttävlan, OS och Headley Britannia","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"35 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/ee22218b-f5eb-476d-a533-43b487e9caaa?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q549013: Object.freeze({"id":"darren-campbell-best-richard-parr","type":"audio","title":"Darren Campbell om stafettguldet, OS-silvret och sprintkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"37 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/741bace5-4c55-4cfd-a88b-a4a8209cfc16?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q1174439: Object.freeze({"id":"david-florence-best-richard-parr","type":"audio","title":"David Florence om tre OS-silver och kanotslalom","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"31 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/67703860-1370-46bb-8d8b-b0e3ce718142?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q1134364: Object.freeze({"id":"nick-gillingham-best-richard-parr","type":"audio","title":"Nick Gillingham om simkarriären, två OS-medaljer och målsättning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"37 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/3981bb45-7f55-4587-bc49-b5607c64e987?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q16209823: Object.freeze({"id":"jeff-henderson-best-richard-parr","type":"audio","title":"Jeff Henderson om längdhoppsguldet i Rio och vägen dit","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"25 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/3db9353b-cb68-4fc2-8c0b-815abd3fa755?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q6271400: Object.freeze({"id":"jon-potter-best-richard-parr","type":"audio","title":"Jon Potter om OS-guldet i Seoul och lagarbete","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"38 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/821e6c9e-043b-4ed4-8e8e-c97d08855b8d?bgColor=0b1f3a&accentColor=F0F2F5","year":1988,"edition":"Seoul 1988"}),
  Q444896: Object.freeze({"id":"keri-anne-payne-best-richard-parr","type":"audio","title":"Keri-Anne Payne om OS-silvret i Peking och simning i öppet vatten","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"57 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/168c768f-2aa1-4686-9aad-b1e0b9b0d593?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q924475: Object.freeze({"id":"robbie-renwick-best-richard-parr","type":"audio","title":"Robbie Renwick om simträning, VM-guldet och målsättning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"35 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/29fe8b5a-e418-4ff8-af7c-da0eebc5c102?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q452883: Object.freeze({"id":"annie-vernon-best-richard-parr","type":"audio","title":"Annie Vernon om OS-silvret i Peking och roddkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"31 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/270e8657-f80d-40b4-a80a-2ae323e5defb?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q261792: Object.freeze({"id":"liz-mccolgan-best-richard-parr","type":"audio","title":"Liz McColgan om löparkarriären, träningen och vägen tillbaka","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"46 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/23f4f9d4-411c-44ad-92c4-fbd786a3dbbf?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2521923: Object.freeze({"id":"etienne-stott-best-richard-parr","type":"audio","title":"Etienne Stott om kanotslalomguldet i London och idrottspsykologi","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"47 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/f760f6cd-f6a5-40ae-b34c-45c4d5fa3a3f?bgColor=0b1f3a&accentColor=F0F2F5","year":2012,"edition":"London 2012"}),
  Q433155: Object.freeze({"id":"ellen-hoog-best-richard-parr","type":"audio","title":"Ellen Hoog om OS-gulden i landhockey, träning och kost","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"30 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/4d01299f-b983-4c31-9d17-9e287e01add8?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2993488: Object.freeze({"id":"connor-fields-best-richard-parr","type":"audio","title":"Connor Fields om BMX-guldet i Rio och vägen dit","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"42 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/20c4c068-59ba-4373-a32d-e6055f78c7f0?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q1027224: Object.freeze({"id":"tom-shields-best-richard-parr","type":"audio","title":"Tom Shields om guldet i Rio, stafetten och simträningen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"35 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/bfc9bb8b-ebd8-4952-b1da-9dec4200ae65?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q452577: Object.freeze({"id":"anna-tunnicliffe-best-richard-parr","type":"audio","title":"Anna Tunnicliffe om seglingsguldet i Peking och övergången till CrossFit","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"27 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/f57dab6c-261e-4e10-be28-a478f0e61d68?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q458745: Object.freeze({"id":"patrizia-kummer-best-richard-parr","type":"audio","title":"Patrizia Kummer om OS-guldet, mental träning och livet efter Sotji","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"37 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/2310834a-8ed5-4d84-9800-e2947578cc3f?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q16225961: Object.freeze({"id":"maddie-hinch-best-richard-parr","type":"audio","title":"Maddie Hinch om straffräddningarna och OS-guldet i Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"24 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/e84c8fcc-e724-4ea5-a1be-a689744411f8?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q288379: Object.freeze({"id":"caroline-lind-best-richard-parr","type":"audio","title":"Caroline Lind om två OS-guld, ledarskap och lagarbete","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/7d728588-771a-4ce1-be3c-8d7a5ac2138c?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q738858: Object.freeze({"id":"matt-langridge-best-richard-parr","type":"audio","title":"Matt Langridge om vägen från OS-brons till guldet i Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"43 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/a9dd8df6-810c-40e6-99c9-c79b0f61f068?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q2039836: Object.freeze({"id":"heather-stanning-best-richard-parr","type":"audio","title":"Heather Stanning om de dubbla OS-gulden och samarbetet med Helen Glover","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"40 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/5bab5e7f-84f0-43fa-99be-17bc1fd8deca?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q3305002: Object.freeze({"id":"joe-jacobi-best-richard-parr","type":"audio","title":"Joe Jacobi om OS-guldet i Barcelona och hur han fick tillbaka sin medalj","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"65 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/467ef877-de97-4ee7-bd79-8f720ade2d71?bgColor=0b1f3a&accentColor=F0F2F5","year":1992,"edition":"Barcelona 1992"}),
  Q69830: Object.freeze({"id":"nicola-thost-best-richard-parr","type":"audio","title":"Nicola Thost om OS-guldet i Nagano och snowboardens utveckling","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"31 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/f7e8a166-7af8-417b-b44d-3c30a46c80d7?bgColor=0b1f3a&accentColor=F0F2F5","year":1998,"edition":"Nagano 1998"}),
  Q523477: Object.freeze({"id":"matteo-tagliariol-best-richard-parr","type":"audio","title":"Matteo Tagliariol om OS-guldet i Peking och fäktarkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"43 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/1d40df2c-9fda-4d5f-875b-386857f774aa?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q1027353: Object.freeze({"id":"callum-skinner-best-richard-parr","type":"audio","title":"Callum Skinner om OS-guldet och sprintfinalen i Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"45 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/788be822-6fb7-47ab-8d9f-078029b29211?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q3503797: Object.freeze({"id":"theresa-zabell-best-richard-parr","type":"audio","title":"Theresa Zabell om två OS-guld i segling och hemmaspelen i Barcelona","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/261415cd-9d78-43f9-8293-eeddb6e2df8c?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q439129: Object.freeze({"id":"michelle-carter-best-richard-parr","type":"audio","title":"Michelle Carter om den avgörande guldstöten i Rio och självförtroende","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/7004bb13-7f3c-4288-98c2-80f178329967?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q2565215: Object.freeze({"id":"jan-blokhuijsen-best-richard-parr","type":"audio","title":"Jan Blokhuijsen om OS-guldet i lagtempo och rivalerna på isen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/fc8f0f9c-9a83-4f2e-bd0f-39e06790284d?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q15623158: Object.freeze({"id":"katie-archibald-best-richard-parr","type":"audio","title":"Katie Archibald om lagguldet i Rio och livet som olympisk mästare","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"52 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/90ea6545-278c-414c-b60c-32ab01e98557?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q4954028: Object.freeze({"id":"brad-jacobs-best-richard-parr","type":"audio","title":"Brad Jacobs om OS-guldet i Sotji och kanadensisk curling","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/4e022928-601c-49fe-8788-0f5ebb7dcdc1?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q4885882: Object.freeze({"id":"ben-hunt-davis-best-richard-parr","type":"audio","title":"Ben Hunt-Davis om vägen till OS-guld med den brittiska åttan","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"38 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/cc345cbb-3814-46f8-9acc-3a43205d0ad0?bgColor=0b1f3a&accentColor=F0F2F5","year":2000,"edition":"Sydney 2000"}),
  Q3130743: Object.freeze({"id":"natasha-watley-best-richard-parr","type":"audio","title":"Natasha Watley om OS-guldet i Aten och livet som softbollspelare","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"33 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/e7bca52f-2dd0-4d34-9f41-5cccd7eea32f?bgColor=0b1f3a&accentColor=F0F2F5","year":2004,"edition":"Aten 2004"}),
  Q2975753: Object.freeze({"id":"jonny-moseley-best-richard-parr","type":"audio","title":"Jonny Moseley om OS-guldet i Nagano och utvecklingen av puckelpist","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"40 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/daff0bbe-d422-412e-93d1-9b6670c43163?bgColor=0b1f3a&accentColor=F0F2F5","year":1998,"edition":"Nagano 1998"}),
  Q1047201: Object.freeze({"id":"casey-fitzrandolph-best-richard-parr","type":"audio","title":"Casey FitzRandolph om OS-guldet i Salt Lake City och livet efter idrotten","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"48 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/63718f8b-e2e2-4902-89f0-a9814c2ab2a3?bgColor=0b1f3a&accentColor=F0F2F5","year":2002,"edition":"Salt Lake City 2002"}),
  Q94374: Object.freeze({"id":"stefan-groothuis-best-richard-parr","type":"audio","title":"Stefan Groothuis om motgångarna och OS-guldet i Sotji","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"56 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/39b03afd-8cc3-4a0c-b45e-621d6ad1e6f9?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q3022693: Object.freeze({"id":"denis-gargaud-chanut-best-richard-parr","type":"audio","title":"Denis Gargaud Chanut om OS-guldet i Rio och livet som entreprenör","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"39 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/f3d6d4ad-cf61-443a-a707-ec4e609e9fc0?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q446833: Object.freeze({"id":"misty-hyman-best-richard-parr","type":"audio","title":"Misty Hyman om OS-guldet i Sydney och mental träning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"48 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/2ddb6177-55a5-450d-8bd3-adab21db3932?bgColor=0b1f3a&accentColor=F0F2F5","year":2000,"edition":"Sydney 2000"}),
  Q235784: Object.freeze({"id":"brooke-bennett-best-richard-parr","type":"audio","title":"Brooke Bennett om tre OS-guld och vägen till toppen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"49 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/0749e7d9-1bd8-44eb-85bc-f450e655e400?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q434352: Object.freeze({"id":"chad-hedrick-best-richard-parr","type":"audio","title":"Chad Hedrick om OS-guldet i Turin och livet efter skridskoåkningen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"22 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/b5449731-d34b-4a33-b3cc-b8149677bc2b?bgColor=0b1f3a&accentColor=F0F2F5","year":2006,"edition":"Turin 2006"}),
  Q944455: Object.freeze({"id":"jasey-jay-anderson-best-richard-parr","type":"audio","title":"Jasey-Jay Anderson om OS-guldet i Vancouver och snowboardkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"46 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/1669b357-d0e7-4801-b173-82335d86a092?bgColor=0b1f3a&accentColor=F0F2F5","year":2010,"edition":"Vancouver 2010"}),
  Q442605: Object.freeze({"id":"kerri-pottharst-best-richard-parr","type":"audio","title":"Kerri Pottharst om beachvolleybollguldet på hemmaplan","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"46 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/3ecd640d-834f-42a5-a81c-659c68afddbd?bgColor=0b1f3a&accentColor=F0F2F5","year":2000,"edition":"Sydney 2000"}),
  Q435769: Object.freeze({"id":"tanja-frieden-best-richard-parr","type":"audio","title":"Tanja Frieden om OS-guldet i snowboardcross","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"45 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/241de021-79b3-4aba-88ba-4387a56236a3?bgColor=0b1f3a&accentColor=F0F2F5","year":2006,"edition":"Turin 2006"}),
  Q240846: Object.freeze({"id":"dominique-gisin-best-richard-parr","type":"audio","title":"Dominique Gisin om det delade OS-guldet i störtlopp","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"41 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/b02b4d82-edf6-4700-9f68-f09b0169a92b?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q4957070: Object.freeze({"id":"brandon-slay-best-richard-parr","type":"audio","title":"Brandon Slay om sitt OS-guld och brottarkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/82434697-bd38-4bf7-8323-9106f1e57680?bgColor=0b1f3a&accentColor=F0F2F5","year":2000,"edition":"Sydney 2000"}),
  Q550685: Object.freeze({"id":"mario-matt-best-richard-parr","type":"audio","title":"Mario Matt om OS-guldet i slalom och den alpina karriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/dceb54d3-e852-47b7-9a62-f9536e4b348c?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q360527: Object.freeze({"id":"lenny-krayzelburg-best-richard-parr","type":"audio","title":"Lenny Krayzelburg om fyra OS-guld och träningen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"45 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/e4b0fd32-873f-4da6-8206-89f002b91838?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q316156: Object.freeze({"id":"bryan-clay-best-richard-parr","type":"audio","title":"Bryan Clay om vägen från OS-silver till guld i tiokamp","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"57 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/8c4e4783-66f7-4467-a545-6d6d87afb5db?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q257049: Object.freeze({"id":"emma-snowsill-best-richard-parr","type":"audio","title":"Emma Snowsill om OS-guldet i Peking och mental träning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"47 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/8ff3fe6b-28ec-48d7-8ca5-d522c921f404?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q1200109: Object.freeze({"id":"derek-redmond-best-richard-parr","type":"audio","title":"Derek Redmond om den oförglömliga semifinalen i Barcelona","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"57 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/eec02b81-75ab-420c-bfe6-eb042f084637?bgColor=0b1f3a&accentColor=F0F2F5","year":1992,"edition":"Barcelona 1992"}),
  Q4084036: Object.freeze({"id":"jorrit-bergsma-best-richard-parr","type":"audio","title":"Jorrit Bergsma om OS-guldet i Sotji och åren på isen","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/c1e42b4a-4b29-4077-bf74-c8c4620f1793?bgColor=0b1f3a&accentColor=F0F2F5","year":2014,"edition":"Sotji 2014"}),
  Q449891: Object.freeze({"id":"beezie-madden-best-richard-parr","type":"audio","title":"Beezie Madden om OS-gulden och samspelet med hästarna","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"29 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/3ee7b233-4b04-4ccf-9a11-6df665d26508?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q372735: Object.freeze({"id":"mahe-drysdale-best-richard-parr","type":"audio","title":"Mahé Drysdale om rodd, OS-gulden och målfotot i Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"44 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/e2feacd7-88ee-4b51-9bdd-394dc79c40fa?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2666315: Object.freeze({"id":"kim-st-pierre-best-richard-parr","type":"audio","title":"Kim St-Pierre om tre OS-guld och karriären som ishockeymålvakt","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"41 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/82a833a2-b63e-4c49-806f-9314e0de25a5?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2941581: Object.freeze({"id":"cat-osterman-best-richard-parr","type":"audio","title":"Cat Osterman om OS-guldet och livet som softbollspelare","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"39 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/8dc0b745-878d-4178-a384-1adfbcf85db5?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q4696918: Object.freeze({"id":"katerina-stefanidi-best-richard-parr","type":"audio","title":"Katerina Stefanidi om vägen till OS-guldet i Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/9afdd4ea-5673-4b1f-ba19-bc78da7913ac?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q230858: Object.freeze({"id":"rebecca-soni-best-richard-parr","type":"audio","title":"Rebecca Soni om sex OS-medaljer och mental träning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"48 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/07f79ccb-a4f2-4bd3-833d-e949e348c389?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q228660: Object.freeze({"id":"stephanie-rice-best-richard-parr","type":"audio","title":"Stephanie Rice om tre OS-guld och målmedveten träning","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"43 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/e3bdcfd8-84db-45b3-8dec-78eb0f398775?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q497747: Object.freeze({"id":"jochem-uytdehaage-best-richard-parr","type":"audio","title":"Jochem Uytdehaage om OS-gulden i Salt Lake City","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/30efa75a-4dce-4848-8e6c-1fe90f14bfe8?bgColor=0b1f3a&accentColor=F0F2F5","year":2002,"edition":"Salt Lake City 2002"}),
  Q442730: Object.freeze({"id":"eve-muirhead-best-richard-parr","type":"audio","title":"Eve Muirhead om curling, stress och vägen till världseliten","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"32 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/c61a691b-9dc4-4dab-9aa7-1aa5c4e00cd4?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q166207: Object.freeze({"id":"kristine-lilly-best-richard-parr","type":"audio","title":"Kristine Lilly om fotboll, OS-gulden och den långa karriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"37 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/d828e428-fb4e-43d2-b1b4-58d9dbac888a?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q256571: Object.freeze({"id":"tianna-bartoletta-best-richard-parr","type":"audio","title":"Tianna Bartoletta om längdhopp, stafett och OS-guld","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"47 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/a457c0a6-4746-4820-978b-53e5231be91b?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q2521890: Object.freeze({"id":"tim-brabants-best-richard-parr","type":"audio","title":"Tim Brabants om OS-guldet i Peking och läkarkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"39 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/9e0e6a1f-5776-4610-a611-7d65d288ad9d?bgColor=0b1f3a&accentColor=F0F2F5","year":2008,"edition":"Peking 2008"}),
  Q233332: Object.freeze({"id":"gigi-fernandez-best-richard-parr","type":"audio","title":"Gigi Fernández om dubbelkarriären och två OS-guld","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"41 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/7d8ddb4a-711c-4e80-a42e-558b76cfd676?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q227400: Object.freeze({"id":"susan-francia-best-richard-parr","type":"audio","title":"Susan Francia om roddkarriären och två OS-guld","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"39 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/2193005b-198a-4977-a6e4-99071aea8485?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q217522: Object.freeze({"id":"gregor-schlierenzauer-best-richard-parr","type":"audio","title":"Gregor Schlierenzauer om backhoppning och livet som elitidrottare","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"33 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/4aa76b27-355a-42f0-a6a5-e0c06da608be?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q188197: Object.freeze({"id":"fabian-cancellara-best-richard-parr","type":"audio","title":"Fabian Cancellara om cykelkarriären och livet efter Rio","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"24 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/153d24ea-07c1-4d84-93e7-06c7e4c50b75?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q10089: Object.freeze({"id":"julia-mancuso-best-richard-parr","type":"audio","title":"Julia Mancuso om OS-guldet i Turin och mental styrka","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/56771e74-9de3-4638-9012-dc7eb6774656?bgColor=0b1f3a&accentColor=F0F2F5","year":2006,"edition":"Turin 2006"}),
  Q270331: Object.freeze({"id":"kelly-clark-best-richard-parr","type":"audio","title":"Kelly Clark om tre OS-medaljer och snowboardkarriären","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"44 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/9091d0c4-e2b7-451d-9a95-c487cabf6667?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q285240: Object.freeze({"id":"nathan-adrian-best-richard-parr","type":"audio","title":"Nathan Adrian om OS i Rio 2016 och sin simkarriär","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/c11dc9ba-c06f-4401-9752-4c6b538d576a?bgColor=0b1f3a&accentColor=F0F2F5","year":2016,"edition":"Rio de Janeiro 2016"}),
  Q229937: Object.freeze({"id":"natalie-coughlin-best-richard-parr","type":"audio","title":"Natalie Coughlin om sina tolv OS-medaljer","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"45 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/d6ad88b1-5c60-401c-975f-3ffa4a1bb2bc?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q235029: Object.freeze({"id":"hayley-wickenheiser-best-richard-parr","type":"audio","title":"Hayley Wickenheiser om ishockeykarriären och fyra OS-guld","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"26 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/bdc7d061-fd9f-4a83-b1df-f17c7fab2f96?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q5796: Object.freeze({"id":"veronica-campbell-brown-best-richard-parr","type":"audio","title":"Veronica Campbell-Brown om sprintkarriären och OS-gulden","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"34 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/17479fe6-bf13-4dac-8b55-51815b191103?bgColor=0b1f3a&accentColor=F0F2F5"}),
  Q257672: Object.freeze({"id":"shannon-miller-best-richard-parr","type":"audio","title":"Shannon Miller om lagguldet i Atlanta och livet som gymnast","source":"Best in the World with Richard Parr · Acast","language":"Engelska","duration":"37 min","embed":"https://embed.acast.com/$/7b53a94e-0d15-4ffe-92bd-93bab69a181a/484361f7-ad46-4999-8317-ca1c4e907f1f?bgColor=0b1f3a&accentColor=F0F2F5","year":1996,"edition":"Atlanta 1996"}),
  Q372259: Object.freeze({"id":"john-akii-bua-eurosport-olympic-stories","type":"audio","title":"John Akii-Bua och Ugandas första OS-guld","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"43 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60e390dc6fc8a000128504d1?bgColor=424b5a&accentColor=F0F2F5","year":1972,"edition":"München 1972"}),
  Q536992: Object.freeze({"id":"anton-geesink-eurosport-olympic-stories","type":"audio","title":"Anton Geesinks judoguld i Tokyo 1964","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"26 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60abc0fcc6d2420012f1c5fe?bgColor=424b5a&accentColor=F0F2F5","year":1964,"edition":"Tokyo 1964"}),
  Q311048: Object.freeze({"id":"donovan-bailey-eurosport-olympic-stories","type":"audio","title":"Donovan Bailey: världsrekordet på 100 meter i Atlanta","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"36 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60b613de57e99c00199ca1ae?bgColor=424b5a&accentColor=F0F2F5","year":1996,"edition":"Atlanta 1996"}),
  Q465671: Object.freeze({"id":"kerri-strug-eurosport-olympic-stories","type":"audio","title":"Kerri Strug och det historiska lagguldet i Atlanta","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"33 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60c875a66af5920019aed1d9?bgColor=424b5a&accentColor=F0F2F5","year":1996,"edition":"Atlanta 1996"}),
  Q229040: Object.freeze({"id":"dawn-fraser-eurosport-olympic-stories","type":"audio","title":"Dawn Fraser och de tre raka OS-gulden","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"41 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60d1a60d71c8880013cc555d?bgColor=424b5a&accentColor=F0F2F5"}),
  Q311332: Object.freeze({"id":"greg-louganis-eurosport-olympic-stories","type":"audio","title":"Greg Louganis och de olympiska dubbelsegrarna","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"38 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60e447ec0dc65200122afa22?bgColor=424b5a&accentColor=F0F2F5"}),
  Q52604: Object.freeze({"id":"bob-beamon-eurosport-olympic-stories","type":"audio","title":"Bob Beamon: seklets längdhopp i Mexico City","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"32 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60f8a42df9cf20001230e4ac?bgColor=424b5a&accentColor=F0F2F5","year":1968,"edition":"Mexico City 1968"}),
  Q36107: Object.freeze({"id":"muhammad-ali-eurosport-olympic-stories","type":"audio","title":"Muhammad Ali: från OS-guldet i Rom till elden i Atlanta","source":"Eurosport · The Essential Olympic Stories · Acast","language":"Engelska","duration":"30 min","embed":"https://embed.acast.com/$/609bce80561ef025f555c9c9/60fa1c3cf767d70012dbf901?bgColor=424b5a&accentColor=F0F2F5","year":1960,"edition":"Rom 1960"}),
  Q216256: Object.freeze({id:'g8EuVJCGQag',title:'Marit Bjørgen på hemmaplan i Holmenkollen',source:'FIS Cross Country',language:'Engelska',duration:'3 min'}),
  Q189408: Object.freeze({id:'C3zBMRdbFVQ',title:'Ole Einar Bjørndalen om sina bästa minnen från skidskyttet',source:'International Biathlon Union',language:'Engelska',duration:'7 min'}),
  Q201517: Object.freeze({id:'aTsXdA2g36M',title:'Ryan Lochte inför OS i Rio 2016',source:'USA Swimming',language:'Engelska',duration:'1 min 25 s',year:2016,edition:'Rio de Janeiro 2016'}),
  Q19376368: Object.freeze({id:'HxiBy506h5k',title:'Johannes Klæbo om framgång och balans i livet',source:'NBC Sports',language:'Engelska',duration:'19 min'}),
  Q241722: Object.freeze({id:'anette-norberg-guldhjaltarna',type:'audio',title:'Anette Norberg om curlingguldet i Vancouver 2010',source:'Guldhjältarna · Acast',language:'Svenska',duration:'77 min',embed:'https://embed.acast.com/$/69476301-e2e6-4b66-a605-20882e6e854d/aa9402c8-a792-41a9-a509-7453ffbb737f?bgColor=81603f&accentColor=F0F2F5',year:2010,edition:'Vancouver 2010'}),
  Q532204: Object.freeze({id:'lars-frolander-guldhjaltarna',type:'audio',title:'Lars Frölander om OS-guldet i Sydney 2000',source:'Guldhjältarna · Acast',language:'Svenska',duration:'96 min',embed:'https://embed.acast.com/$/69476301-e2e6-4b66-a605-20882e6e854d/9e829f14-2e3f-440c-bcc2-c80c9a34dcde?bgColor=81603f&accentColor=F0F2F5',year:2000,edition:'Sydney 2000'}),
  Q1342524: Object.freeze({id:'jorgen-jonsson-guldhjaltarna',type:'audio',title:'Jörgen Jönsson om Tre Kronors OS-guld i Turin 2006',source:'Guldhjältarna · Acast',language:'Svenska',duration:'120 min',embed:'https://embed.acast.com/$/69476301-e2e6-4b66-a605-20882e6e854d/3e915a8c-64ab-4991-854d-5a28d0b4762d?bgColor=81603f&accentColor=F0F2F5',year:2006,edition:'Turin 2006'}),
  Q240731: Object.freeze({id:'magdalena-forsberg-guldhjaltarna',type:'audio',title:'Magdalena Forsberg om VM-gulden och skidskyttekarriären',source:'Guldhjältarna · Acast',language:'Svenska',duration:'89 min',embed:'https://embed.acast.com/$/69476301-e2e6-4b66-a605-20882e6e854d/12e0d2fa-565a-458d-84a4-5fa557fded54?bgColor=81603f&accentColor=F0F2F5'}),
  Q1933: Object.freeze({id:'anja-parson-framgangspodden',type:'audio',title:'Anja Pärson om skidkarriären och att bli bäst i världen',source:'Framgångspodden · Acast',language:'Svenska',duration:'86 min',embed:'https://embed.acast.com/61d557da47aaaf00131bbbb2/61d557e62994e50012e159e9'}),
  Q223672: Object.freeze({id:'carolina-kluft-vintersportpodden',type:'audio',title:'Carolina Klüft om sjukampskarriären och livet efter elitidrotten',source:'Vintersportpodden · Acast',language:'Svenska',duration:'68 min',embed:'https://embed.acast.com/601da530e4726669fb0152b9/614c847cca9d7100123f2608'}),
  Q460392: Object.freeze({id:'johan-olsson-vintersportpodden',type:'audio',title:'Johan Olsson om mental styrka och mästerskapen',source:'Vintersportpodden · Acast',language:'Svenska',duration:'77 min',embed:'https://embed.acast.com/601da530e4726669fb0152b9/60afe20cbcce600012cebccc'}),
  Q5799: Object.freeze({id:'felix-to-dine-for',type:'audio',title:'Allyson Felix om OS-karriären och livet efter elitidrotten',source:'To Dine For · Acast',language:'Engelska',duration:'27 min',embed:'https://embed.acast.com/625837a1508fc9001240a785/6839ecc6b2e4c2434b13f5e2'}),
  Q270686: Object.freeze({id:'leisel-jones-shaped',type:'audio',title:'Leisel Jones om medaljerna och pressen som olympisk simmare',source:'Shaped by Trent Cotchin · Acast',language:'Engelska',duration:'63 min',embed:'https://embed.acast.com/670c97e24973799246a97357/693cc55d2bda36b3537c3fe5'}),
  Q353966: Object.freeze({id:'gary-hall-d-talk',type:'audio',title:'Gary Hall Jr. om sin OS-karriär med typ 1-diabetes',source:'International Diabetes Federation · D-Talk · Acast',language:'Engelska',duration:'53 min',embed:'https://embed.acast.com/6214f04174d82e00145af407/676270836ba7599e645da1ab'}),
  Q131237: Object.freeze({id:"39XnuKZQA70",title:"Carl Lewis ser tillbaka på sina OS-ögonblick",source:"LA28",language:'Engelska',duration:"5 min"}),
  Q1189: Object.freeze({id:"vPEvXbD1Ncg",title:"Usain Bolt om sina tre guld i London",source:"Olympic Games",language:'Engelska',duration:"6 min"}),
  Q185044: Object.freeze({id:"vFDNXpdV5-U",title:"Ian Thorpe om karriären och vad som drev honom",source:"Amazon Prime Video Sport",language:'Engelska',duration:"2 min"}),
  Q229926: Object.freeze({id:"oVBEMF_OHYI",title:"Intervju med Dara Torres",source:"USA Swimming",language:'Engelska',duration:"12 min"}),
  Q14638241: Object.freeze({id:"Hq2HlbHwDlo",title:"Emma McKeon om karriärslutet och OS i Paris",source:"SwimSwam",language:'Engelska',duration:"49 min"}),
  Q235315: Object.freeze({id:'sarah-simma-lugnt',type:'audio',title:'Sarah Sjöström om livet som elitsimmare',source:'Simma Lugnt · Acast',language:'Svenska',duration:'32 min',embed:'https://embed.acast.com/685c068de36cea9c16a2d516/6874b9dc132b0fdbd9aa4792'}),
  Q233270: Object.freeze({id:'VdQtzfRVEcI',title:'Framgångens baksida och livet efter karriären',source:'Framgångspodden',language:'Svenska',duration:'55 min'}),
  Q33228: Object.freeze({id:'P4L1hLgJNIM',title:'Nadia Comăneci om sin historiska tia i Montréal',source:'CityNews',language:'Engelska',duration:'3 min'}),
  Q39562: Object.freeze({id:'9PWcKFUbefs',title:'Michael Phelps om karriären inför OS i Rio',source:'USA Swimming',language:'Engelska',duration:'4 min'}),
});


// Official Acast embeds use either 24-digit ObjectIds or UUIDs.
// Accept the publisher's optional $ route and color-only query parameters.
const acastId='(?:[a-f0-9]{24}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})';
const acastPath=new RegExp('^/(?:\\$/)?'+acastId+'/'+acastId+'$','i');
export function validAcastEmbed(value){
 try{
  const u=new URL(value);
  return u.origin==='https://embed.acast.com'&&!u.username&&!u.password&&!u.hash&&acastPath.test(u.pathname)&&[...u.searchParams].every(([k,v])=>['bgColor','accentColor'].includes(k)&&/^[a-f0-9]{6}$/i.test(v));
 }catch{return false}
}

export function listProfileInterviews(){return Object.entries(interviews).map(([qid,clip])=>({...clip,qid,kind:clip.type==='audio'||clip.source==='Framgångspodden'?'podcast':'interview'}))}

export function profileInterview(qid){
 return Object.hasOwn(interviews,qid) ? interviews[qid] : null;
}

let apiPromise;
function loadPlayerAPI(){
 if(globalThis.YT?.Player)return Promise.resolve(globalThis.YT);
 if(apiPromise)return apiPromise;
 apiPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://www.youtube.com/iframe_api';
  let finished=false;
  const finish=err=>{
   if(finished)return;finished=true;
   clearInterval(poll);clearTimeout(timeout);
   if(err){script.remove();apiPromise=null;reject(err);}
   else resolve(globalThis.YT);
  };
  const poll=setInterval(()=>{if(globalThis.YT?.Player)finish();},80);
  const timeout=setTimeout(()=>finish(new Error('YouTube-spelaren svarar inte')),8500);
  script.addEventListener('error',()=>finish(new Error('YouTube-spelaren kunde inte laddas')),{once:true});
  document.head.append(script);
 });
 return apiPromise;
}

const style=`
.os-interview{margin:18px 0 16px;border:1px solid #d5e0ee;border-radius:12px;background:#f4f8ff;overflow:hidden;color:#0c1e37}
.os-interview [hidden]{display:none!important}
.os-interview .os-interview-toggle{display:flex;align-items:center;text-align:left;width:100%;gap:13px;border:0;border-radius:0;padding:14px 16px;color:inherit;background:transparent;cursor:pointer;min-height:64px}
.os-interview .os-interview-toggle:hover{background:#e8f1ff}
.os-interview .os-interview-toggle:focus-visible{outline:3px solid #0866cc;outline-offset:-4px}
.os-interview .os-interview-icon{width:44px;height:44px;background:#084fae;color:white;border-radius:50%;display:grid;place-items:center;flex:none;font:18px/1 Arial,sans-serif}
.os-interview .os-interview-copy{min-width:0;display:grid;gap:4px;line-height:1.28}
.os-interview .os-interview-kicker{color:#084fae;letter-spacing:.1em;text-transform:uppercase;font:700 11px/1.2 Arial,sans-serif}
.os-interview .os-interview-title{color:#102741;font-size:clamp(15px,3vw,18px);font-weight:750}
.os-interview .os-interview-meta,.os-interview .os-interview-credit{color:#425c77;font-size:12px;font-weight:400}
.os-interview .os-interview-body{padding:0 12px 12px}
.os-interview iframe{display:block;width:100%;aspect-ratio:16/9;min-height:200px;border:0;border-radius:8px;background:#081527}
.os-interview-audio iframe{height:190px;min-height:0;aspect-ratio:auto;background:#f4f8ff}
.os-interview .os-interview-credit{display:block;margin:7px 3px 0}
.os-interview .os-interview-status{margin:4px 3px 0;padding:12px;background:#e8eff9;border-radius:8px;font-size:14px}
@media(max-width:475px){.os-interview .os-interview-toggle{padding:12px}.os-interview .os-interview-body{padding:0 8px 8px}}
`;
function element(tag,cls,content){
 const el=document.createElement(tag);el.className=cls;if(content)el.textContent=content;return el;
}

export function mountProfileInterview(before,qid,signal){
 const clip=profileInterview(qid);
 if(!clip||!before?.isConnected||signal.aborted||(clip.type==='audio'&&!validAcastEmbed(clip.embed)))return null;
 if(!document.getElementById('os-interview-styles')){
  const sheet=document.createElement('style');sheet.id='os-interview-styles';sheet.textContent=style;document.head.append(sheet);
 }
 const audio=clip.type==='audio';
 const label=audio?'Podd':'Intervju';
 const section=element('section',audio?'os-interview os-interview-audio':'os-interview');
 section.setAttribute('aria-label',label);
 const open=element('button','os-interview-toggle');
 open.type='button';
 const icon=element('span','os-interview-icon','▶');
 icon.setAttribute('aria-hidden','true');
 const copy=element('span','os-interview-copy');
 copy.append(element('span','os-interview-kicker',label),element('strong','os-interview-title',clip.title),element('span','os-interview-meta',clip.language+' · '+clip.duration));
 const body=element('div','os-interview-body');body.id='os-interview-'+clip.id;body.hidden=true;
 const playLabel=(audio?'Öppna podd: ':'Spela intervju: ')+clip.title;
 open.setAttribute('aria-controls',body.id);open.setAttribute('aria-expanded','false');open.setAttribute('aria-label',playLabel);
 open.append(icon,copy);section.append(open,body);before.before(section);
 let player=null,generation=0;
 function stop(){
  generation++;player?.destroy();player=null;
  body.replaceChildren();body.hidden=true;icon.textContent='▶';
  open.setAttribute('aria-expanded','false');open.setAttribute('aria-label',playLabel);
 }
 signal.addEventListener('abort',stop,{once:true});
 open.addEventListener('click',async()=>{
  if(signal.aborted)return;
  if(!body.hidden){stop();return;}
  const ticket=++generation;
  const current=()=>ticket===generation&&!signal.aborted&&section.isConnected;
  body.hidden=false;icon.textContent='×';
  open.setAttribute('aria-expanded','true');open.setAttribute('aria-label',audio?'Stäng podden':'Stäng intervjun');
  const credit=element('small','os-interview-credit',clip.source+(audio?'':' · YouTube'));
  const frame=document.createElement('iframe');
  frame.title=clip.title;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  if(audio){
   // Use Acast's official player, not a copied audio file or a link out.
   frame.allow='autoplay';
   frame.src=clip.embed;
  }else{
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   frame.allowFullscreen=true;
   const params=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',enablejsapi:'1',origin:location.origin,hl:'sv'});
   frame.src='https://www.youtube-nocookie.com/embed/'+clip.id+'?'+params;
  }
  body.replaceChildren(frame,credit);
  const unavailable=()=>{
   if(!current())return;
   generation++;player?.destroy();player=null;
   const note=element('p','os-interview-status',(audio?'Podden':'Intervjun')+' går inte att spela här just nu. Stäng och försök igen.');
   note.setAttribute('role','status');body.replaceChildren(note,credit);
  };
  frame.addEventListener('error',unavailable,{once:true});
  if(audio)return;
  try{
   const yt=await loadPlayerAPI();
   if(!current())return;
   let mutedOnce=false;
   player=new yt.Player(frame,{events:{
    onReady:({target})=>{if(current())target.playVideo();},
    onAutoplayBlocked:({target})=>{
     if(!current()||mutedOnce)return;
     mutedOnce=true;target.mute();target.playVideo();
    },
    onError:unavailable,
   }});
  }catch{
   // If the optional API is blocked, leave YouTube's own play button in place.
  }
 });
 return section;
}

