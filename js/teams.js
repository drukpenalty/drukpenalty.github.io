// =====================================================
// teams.js  -  ALL TEAMS AND PLAYERS
//
// NATIONS: one line per team:
//   name | letters | strength 1-5 | shirt | second colour | shorts | socks | pattern | name list | region
// CLUBS: every league has 10 clubs. Club names are invented.
// Player names are invented too. In the game you can change every name (Teams > choose a team).
// =====================================================

import { chance } from './random.js';
import { store } from './storage.js';

const N = `
Bhutan|BHU|3|f7a600|d3340f|d3340f|f7a600|half|bhu|South Asia
India|IND|3|1f6fd6|ff9a3c|1f6fd6|1f6fd6|shoulders|ind|South Asia
Nepal|NEP|2|c4122f|1b3f94|1b3f94|c4122f|chevron|nep|South Asia
Bangladesh|BAN|2|0a6b4b|e2333f|ffffff|0a6b4b|band|ban|South Asia
Maldives|MDV|2|d3202a|0b7a4a|ffffff|d3202a|sash|ban|South Asia
Sri Lanka|SRI|1|1a3f9c|f5b82e|1a3f9c|1a3f9c|pinstripes|sri|South Asia
Pakistan|PAK|2|0c5a35|ffffff|ffffff|0c5a35|center|ban|South Asia
Afghanistan|AFG|2|b8202c|1a1a1a|1a1a1a|b8202c|fade|per|South Asia
Japan|JPN|4|16308f|ffffff|16308f|16308f|diamonds|jpn|Asia
South Korea|KOR|4|e23a4a|1a1a1a|1a1a1a|e23a4a|fade|kor|Asia
Iran|IRN|4|ffffff|d3202a|ffffff|ffffff|shoulders|per|Asia
Saudi Arabia|KSA|3|0d7a43|ffffff|0d7a43|0d7a43|pinstripes|ara|Asia
Australia|AUS|3|f5c518|0b5b3b|0b5b3b|ffffff|shoulders|eng|Asia
Qatar|QAT|3|7a1435|ffffff|7a1435|7a1435|sleeves|ara|Asia
UAE|UAE|3|ffffff|d3202a|ffffff|ffffff|band|ara|Asia
Iraq|IRQ|3|0f7a45|ffffff|0f7a45|0f7a45|chevron|ara|Asia
Uzbekistan|UZB|3|ffffff|2a8fd6|ffffff|ffffff|center|uzb|Asia
China|CHN|2|d3202a|ffd21f|d3202a|d3202a|plain|chn|Asia
Thailand|THA|2|1b2f8f|d3202a|1b2f8f|1b2f8f|band|tha|Asia
Vietnam|VIE|2|d3202a|ffd21f|d3202a|d3202a|sash|vie|Asia
Indonesia|IDN|2|d3202a|ffffff|ffffff|d3202a|shoulders|idn|Asia
Malaysia|MAS|2|f5c518|1a1a1a|1a1a1a|f5c518|stripes|idn|Asia
Jordan|JOR|3|ffffff|b8202c|ffffff|ffffff|sash|ara|Asia
Oman|OMA|2|b8202c|ffffff|b8202c|b8202c|fade|ara|Asia
England|ENG|5|fafafa|1b2a57|1b2a57|fafafa|shoulders|eng|Europe
France|FRA|5|22356f|e5383b|ffffff|e5383b|band|fra|Europe
Spain|ESP|5|c8102e|ffc72c|1d2f6f|1d2f6f|sleeves|spa|Europe
Germany|GER|5|f7f7f7|1a1a1a|1a1a1a|f7f7f7|chevron|ger|Europe
Portugal|POR|5|a3152a|0d6b3c|0d6b3c|a3152a|half|por|Europe
Italy|ITA|5|1c5fc4|ffffff|ffffff|1c5fc4|diamonds|ita|Europe
Netherlands|NED|5|f36c21|1a1a1a|f36c21|f36c21|fade|ned|Europe
Belgium|BEL|4|c8202f|1a1a1a|c8202f|c8202f|pinstripes|bel|Europe
Croatia|CRO|4|ffffff|d3202a|ffffff|2450b8|checks|sla|Europe
Switzerland|SUI|4|d3202a|ffffff|ffffff|d3202a|center|ger|Europe
Denmark|DEN|4|c8102e|ffffff|ffffff|c8102e|chevron|sca|Europe
Austria|AUT|3|d3202a|ffffff|ffffff|d3202a|sash|ger|Europe
Poland|POL|3|ffffff|d3202a|d3202a|ffffff|band|pol|Europe
Turkey|TUR|4|d3202a|ffffff|ffffff|d3202a|band|tur|Europe
Ukraine|UKR|3|ffd21f|2450b8|2450b8|ffd21f|shoulders|sla|Europe
Serbia|SRB|3|b8202c|1d2f6f|1d2f6f|ffffff|center|sla|Europe
Scotland|SCO|3|1a2c5b|ffffff|ffffff|1a2c5b|pinstripes|eng|Europe
Wales|WAL|3|c8102e|0d6b3c|c8102e|c8102e|fade|eng|Europe
Sweden|SWE|4|ffd21f|1f5fb8|1f5fb8|ffd21f|sash|sca|Europe
Norway|NOR|4|c8102e|1a2c5b|ffffff|1a2c5b|band|sca|Europe
Czechia|CZE|3|c8102e|1d3f8f|ffffff|1d3f8f|half|sla|Europe
Hungary|HUN|3|b8202c|0d6b3c|ffffff|0d6b3c|plain|hun|Europe
Greece|GRE|3|ffffff|1f6fc4|1f6fc4|ffffff|stripes|gre|Europe
Romania|ROU|3|ffd21f|1d3f8f|ffd21f|ffd21f|pinstripes|rom|Europe
Morocco|MAR|5|b81d2c|0f7a4a|0f7a4a|b81d2c|center|mag|Africa
Senegal|SEN|4|ffffff|0f7a4a|ffffff|ffffff|chevron|waf|Africa
Nigeria|NGA|4|12864a|eaf7ee|eaf7ee|12864a|diamonds|nga|Africa
Egypt|EGY|4|c8102e|1a1a1a|ffffff|1a1a1a|sash|ara|Africa
Algeria|ALG|4|ffffff|0f7a4a|ffffff|ffffff|half|mag|Africa
Ivory Coast|CIV|4|f47a20|0f7a4a|f47a20|f47a20|shoulders|waf|Africa
Ghana|GHA|3|ffffff|1a1a1a|ffffff|ffffff|band|gha|Africa
Cameroon|CMR|3|0f7a4a|d3202a|d3202a|f5c518|chevron|waf|Africa
Tunisia|TUN|3|d3202a|ffffff|ffffff|d3202a|pinstripes|mag|Africa
Mali|MLI|3|f5c518|0f7a4a|0f7a4a|f5c518|sash|waf|Africa
South Africa|RSA|3|f5c518|0b5b3b|0b5b3b|f5c518|fade|saf|Africa
DR Congo|COD|3|2a8fd6|d3202a|2a8fd6|2a8fd6|sash|waf|Africa
Kenya|KEN|2|b8202c|1a1a1a|1a1a1a|b8202c|hoops|eaf|Africa
Zambia|ZAM|2|0f7a4a|f47a20|0f7a4a|0f7a4a|band|saf|Africa
Burkina Faso|BFA|2|0f7a4a|d3202a|0f7a4a|0f7a4a|half|waf|Africa
Cape Verde|CPV|2|1f4fa8|ffffff|1f4fa8|1f4fa8|band|por|Africa
Brazil|BRA|5|ffd42a|0f8a4b|2450b8|ffffff|sleeves|bra|Americas
Argentina|ARG|5|ffffff|74b6e8|1c1c28|ffffff|stripes|spa2|Americas
Uruguay|URU|4|74b6e8|1a1a1a|1a1a1a|1a1a1a|plain|spa2|Americas
Colombia|COL|4|ffd21f|1d2f6f|1d2f6f|d3202a|sash|spa2|Americas
Ecuador|ECU|4|ffd21f|1d3f8f|1d3f8f|d3202a|fade|spa2|Americas
Paraguay|PAR|3|ffffff|d3202a|1d3f8f|1d3f8f|stripes|spa2|Americas
Chile|CHI|3|d3202a|1d3f8f|1d3f8f|ffffff|shoulders|spa2|Americas
Peru|PER|3|ffffff|d3202a|ffffff|ffffff|sash|spa2|Americas
Mexico|MEX|4|0b6b45|ffffff|ffffff|d8262f|diamonds|spa2|Americas
USA|USA|4|ffffff|1b2a57|1b2a57|ffffff|hoops|usa|Americas
Canada|CAN|3|d3202a|ffffff|d3202a|d3202a|half|usa|Americas
Costa Rica|CRC|3|d3202a|1d3f8f|1d3f8f|ffffff|center|spa2|Americas
Panama|PAN|2|d3202a|1d3f8f|d3202a|d3202a|fade|spa2|Americas
Jamaica|JAM|2|ffd21f|0f7a4a|1a1a1a|ffd21f|chevron|usa|Americas
Venezuela|VEN|3|7a1435|ffd21f|7a1435|7a1435|sash|spa2|Americas
Honduras|HON|2|ffffff|2a6fd6|ffffff|ffffff|band|spa2|Americas`;

// League | id | strength of the league | name list | cities
const L = `
Bhutan League|lbhu|2|bhu|Thimphu,Paro,Punakha,Phuentsholing,Bumthang,Trongsa,Gelephu,Samdrup Jongkhar,Mongar,Wangdue
India League|lind|2|ind|Mumbai,Delhi,Kolkata,Chennai,Bengaluru,Goa,Kochi,Guwahati,Hyderabad,Shillong
England League|leng|5|eng|London,Manchester,Liverpool,Birmingham,Leeds,Newcastle,Bristol,Nottingham,Sheffield,Brighton
Spain League|lesp|5|spa|Madrid,Barcelona,Sevilla,Valencia,Bilbao,Zaragoza,Malaga,Granada,Vigo,Palma
Italy League|lita|4|ita|Milan,Rome,Turin,Naples,Florence,Bologna,Genoa,Verona,Bergamo,Palermo
Germany League|lger|4|ger|Munich,Berlin,Dortmund,Hamburg,Cologne,Frankfurt,Leipzig,Stuttgart,Bremen,Hanover
France League|lfra|4|fra|Paris,Marseille,Lyon,Lille,Nice,Bordeaux,Nantes,Rennes,Toulouse,Strasbourg
Portugal League|lpor|3|por|Lisbon,Porto,Braga,Coimbra,Faro,Guimaraes,Aveiro,Setubal,Evora,Funchal
Netherlands League|lned|3|ned|Amsterdam,Rotterdam,Eindhoven,Utrecht,Groningen,Arnhem,Breda,Haarlem,Tilburg,Zwolle
Brazil League|lbra|4|bra|Sao Paulo,Rio,Salvador,Recife,Porto Alegre,Curitiba,Fortaleza,Brasilia,Santos,Manaus`;

const ANIMALS = ['Falcons', 'Comets', 'Titans', 'Storm', 'Phoenix', 'Knights', 'Dragons', 'Thunder', 'Stags', 'Panthers', 'Arrows', 'Pioneers', 'Cobras', 'Hawks', 'Lynx', 'Bisons', 'Sparks', 'Archers'];
const COLOURS = [['14213d', 'fca311'], ['5f0f40', 'fb8b24'], ['0b6e4f', 'fafafa'], ['fafafa', '6a1b9a'], ['1a1a1a', 'e5383b'], ['2a9d8f', '14213d'], ['e76f51', '264653'], ['6a1b9a', 'ffd21f'], ['ffd21f', '1a1a1a'],
  ['8d0801', 'f4d58d'], ['0077b6', 'caf0f8'], ['fafafa', '0b6e4f'], ['ff006e', '1a1a1a'], ['3a5a40', 'f4d58d'], ['1d3557', 'e63946'], ['f4a261', '1a1a1a'], ['480ca8', '4cc9f0'], ['d8f3dc', '1b4332']];
const PATTERNS = ['plain', 'pinstripes', 'sash', 'band', 'shoulders', 'fade', 'chevron', 'center', 'diamonds', 'sleeves', 'hoops', 'half', 'stripes'];

// ---------- NAME LISTS: first names | family names | skin tones from-to | faces | mix (chance of any other look) ----------
const P = `
bhu|Karma,Sonam,Tshering,Kinley,Ugyen,Pema,Jigme,Tashi,Namgay,Sangay,Dorji,Kelzang,Phuntsho,Thinley,Chimi|Dorji,Wangchuk,Tshering,Gyeltshen,Penjor,Tenzin,Namgyel,Wangdi,Choden,Zangpo,Lhendup,Norbu,Rinzin,Jamtsho,Dendup|2-3|3,0|0
ind|Arjun,Rohit,Vikram,Sanjay,Aditya,Rahul,Kiran,Manoj,Nikhil,Suresh,Anil,Deepak|Sharma,Nair,Reddy,Das,Mehta,Singh,Rao,Iyer,Bora,Kapoor,Pillai,Ghosh,Joshi|2-4|0,4,2|0
nep|Bikash,Suman,Prakash,Nabin,Rajan,Dipesh,Kiran,Sagar,Bishal,Anil,Roshan|Thapa,Gurung,Shrestha,Tamang,Rai,Magar,Karki,Adhikari,Limbu,Basnet,Khadka|2-3|3,0|0
ban|Rahim,Tariq,Jamal,Sohel,Imran,Hasan,Farid,Nasir,Rubel,Kamal,Zahid,Bilal|Hossain,Rahman,Ahmed,Karim,Islam,Chowdhury,Malik,Khan,Miah,Siddiq,Uddin|2-4|0,4|0
sri|Nuwan,Kasun,Dinesh,Chamara,Ruwan,Lahiru,Asanka,Sampath,Tharindu|Perera,Silva,Fernando,Bandara,Jayasuriya,Herath,Dissanayake,Gunaratne,Wijesinghe|3-5|0,4|0
jpn|Haruto,Ren,Yuta,Sota,Kaito,Riku,Daiki,Shota,Takumi,Kenta,Naoki,Ryo|Sato,Suzuki,Tanaka,Watanabe,Ito,Yamamoto,Nakamura,Kobayashi,Kato,Mori,Ishii,Ogawa|1-2|3|.05
kor|Min-jun,Ji-ho,Do-yun,Seo-jun,Hyun-woo,Jae-won,Sung-min,Tae-yang,Woo-jin|Kim,Lee,Park,Choi,Jung,Kang,Cho,Yoon,Jang,Lim,Han|1-2|3|0
per|Reza,Amir,Hamid,Navid,Omid,Farhad,Saman,Kaveh,Arash,Milad,Babak|Ahmadi,Karimi,Rostami,Jafari,Moradi,Hashemi,Sadeghi,Rahimi,Nazari,Akbari|1-3|2,4,0|0
ara|Ahmed,Omar,Khalid,Yousef,Faisal,Salem,Hassan,Tariq,Nasser,Majed,Ibrahim,Saad|Al-Harbi,Al-Dosari,Mansour,Haddad,Al-Amri,Saleh,Khalil,Al-Qahtani,Farouk,Nasser,Al-Najjar,Aziz|2-5|2,4,0|.1
uzb|Aziz,Timur,Rustam,Sardor,Jasur,Bekzod,Otabek,Sherzod,Davron|Karimov,Rashidov,Yusupov,Ismoilov,Tursunov,Alimov,Nazarov,Saidov,Umarov|1-3|3,2,0|0
chn|Wei,Jun,Lei,Hao,Tao,Peng,Bo,Ming,Chao,Yang,Feng|Wang,Li,Zhang,Liu,Chen,Zhao,Huang,Zhou,Wu,Sun,Xu|1-2|3|0
tha|Somchai,Anan,Niran,Kittisak,Prasit,Thana,Chai,Worawut,Arthit|Srisai,Boonmee,Chaiyo,Suksan,Thongdee,Wongsa,Saetang,Rattana,Kaewkla|2-3|3,0|0
vie|Minh,Tuan,Hung,Duc,Long,Nam,Quang,Thanh,Viet,Khanh|Nguyen,Tran,Le,Pham,Hoang,Vu,Dang,Bui,Do,Ngo|1-3|3|0
idn|Budi,Agus,Rizky,Andi,Dimas,Fajar,Hafiz,Azlan,Irfan,Yusri|Santoso,Wijaya,Pratama,Saputra,Hidayat,Nugroho,Ismail,Rahman,Setiawan,Yusof|2-4|3,0|0
eng|Jack,Harry,Oliver,Tom,Callum,Lewis,Ryan,Ben,Josh,Reece,Nathan,Marcus,Tyler|Walsh,Carter,Hughes,Bennett,Parker,Reid,Cooper,Mills,Barnes,Fletcher,Doyle,Marsh,Griffin,Osei|0-1|2,4|.35
usa|Tyler,Chris,Jordan,Marcus,Alex,Devin,Cole,Aaron,Brandon,Logan,Jaden|Miller,Brooks,Coleman,Hayes,Foster,Ramirez,Bryant,Sullivan,Grant,Ellis,Powell|0-2|2,4,0|.5
fra|Lucas,Hugo,Theo,Antoine,Julien,Mathis,Yanis,Karim,Moussa,Adrien,Bastien|Moreau,Laurent,Girard,Diallo,Lefevre,Traore,Fontaine,Camara,Roussel,Mercier,Benali,Sylla|0-3|2,4,1,0|.5
ger|Lukas,Felix,Jonas,Leon,Maximilian,Tim,Niklas,Fabian,Moritz,Emre,Jan|Schmidt,Weber,Becker,Hoffmann,Krause,Vogel,Lang,Brandt,Winkler,Yilmaz,Keller,Huber|0-1|2,4|.25
spa|Alvaro,Pablo,Sergio,Diego,Javier,Marcos,Ivan,Hugo,Adrian,Ruben,Mario|Garcia,Romero,Navarro,Ortega,Vidal,Molina,Serrano,Castro,Iglesias,Reyes,Campos,Prieto|0-2|2,4,0|.12
spa2|Mateo,Santiago,Diego,Carlos,Luis,Andres,Juan,Facundo,Nicolas,Emiliano,Cristian,Esteban|Rojas,Medina,Acosta,Cabrera,Vargas,Salazar,Guzman,Paredes,Quiroga,Benitez,Montoya,Figueroa,Pena|1-4|2,4,0|.15
por|Joao,Tiago,Rui,Diogo,Andre,Miguel,Nuno,Goncalo,Rafael,Fabio|Pereira,Cunha,Almeida,Carvalho,Teixeira,Moreira,Vasques,Pinto,Lopes,Monteiro,Barros|1-4|2,4,0|.25
bra|Lucas,Gabriel,Matheus,Rafael,Thiago,Caio,Vitor,Felipe,Igor,Danilo,Wesley|Oliveira,Souza,Santana,Peixoto,Batista,Nogueira,Cardoso,Araujo,Rocha,Farias,Dias|1-6|2,1,4,0|.4
ita|Marco,Luca,Matteo,Andrea,Davide,Simone,Alessio,Nicolo,Gabriele,Pietro|Ricci,Greco,Conti,Marino,Galli,Ferri,Lombardi,Moretti,Rinaldi,Caruso,Villa|0-2|2,4|.1
ned|Daan,Sem,Bram,Lars,Thijs,Ruben,Jesse,Niels,Wout,Jurgen|de Vries,Bakker,Visser,Smit,Mulder,Peters,Hendriks,van Dam,Kuiper,Dekker,Jacobs|0-1|2,4|.35
bel|Arthur,Louis,Noah,Jules,Milan,Senne,Robbe,Amadou,Dries|Janssens,Maes,Jacobs,Dubois,Claes,Lambert,Wouters,Mbala,Leroy,Goossens|0-1|2,4,1|.4
sca|Emil,Oscar,Mikkel,Lars,Erik,Magnus,Anders,Henrik,Jonas,Viktor|Hansen,Lund,Berg,Nilsson,Dahl,Holm,Lindqvist,Solberg,Madsen,Eriksson,Strand|0-0|2,4|.2
sla|Ivan,Marko,Luka,Nikola,Petar,Andrej,Milan,Oleh,Tomas,Filip,Dmytro|Novak,Horvat,Kovac,Petrovic,Babic,Maric,Bondar,Shevchuk,Dvorak,Jovic,Tkach|0-1|2,4|.04
pol|Jakub,Kamil,Piotr,Pawel,Michal,Bartosz,Dawid,Tomasz|Nowak,Wozniak,Mazur,Krawczyk,Zajac,Wrobel,Dudek,Pawlak,Sikora|0-1|2,4|.04
tur|Emre,Can,Burak,Mert,Kerem,Ozan,Deniz,Serkan,Baris|Yildiz,Demir,Kaya,Sahin,Aydin,Arslan,Dogan,Kilic,Ozturk,Polat|0-2|2,4,0|0
hun|Bence,Adam,Balazs,Gergo,Mate,Zoltan,David,Laszlo|Nagy,Kovacs,Toth,Szabo,Horvath,Varga,Kiss,Molnar,Farkas|0-1|2,4|.05
gre|Giorgos,Nikos,Kostas,Dimitris,Yannis,Petros,Stavros,Alexis|Papadakis,Nikolaidis,Georgiou,Pappas,Vlachos,Makris,Economou,Karras|0-2|2,4|.05
rom|Andrei,Mihai,Alexandru,Radu,Stefan,Vlad,Cristian,Bogdan|Popescu,Ionescu,Dumitru,Stan,Marin,Radu,Munteanu,Lazar,Moldovan|0-2|2,4|.05
mag|Youssef,Amine,Hamza,Bilal,Karim,Anis,Sofiane,Rachid,Walid,Nabil|Benali,Haddad,El Amrani,Bouzid,Mansouri,Cherif,Ziani,Tahiri,Belkacem,Saidi|2-4|2,4,0|.12
waf|Moussa,Ibrahima,Cheikh,Amadou,Ousmane,Seydou,Abdou,Lamine,Koffi,Serge|Diop,Ndiaye,Traore,Kone,Fall,Coulibaly,Toure,Sarr,Mbaye,Ouattara,Bamba|5-6|1,4|0
nga|Chinedu,Emeka,Tunde,Segun,Ifeanyi,Obinna,Femi,Uche,Kelechi,Musa|Okafor,Adeyemi,Eze,Balogun,Nwosu,Bello,Okoro,Adebayo,Umar,Obi|5-6|1,4|0
gha|Kwame,Kofi,Yaw,Kojo,Kwabena,Emmanuel,Isaac,Daniel|Mensah,Owusu,Boateng,Asante,Appiah,Addo,Amoah,Osei,Badu|5-6|1,4|0
eaf|Brian,Kevin,Dennis,Collins,Victor,Erick,Joseph,Samuel|Otieno,Kamau,Wanjala,Odhiambo,Mwangi,Kiprop,Omondi,Njoroge|5-6|1,4|0
saf|Thabo,Sipho,Lebo,Bongani,Themba,Patson,Kagiso,Chanda|Dlamini,Nkosi,Mokoena,Khumalo,Banda,Phiri,Ndlovu,Mwale,Zulu|4-6|1,4|.12`;

const POOLS = {};
for (const line of P.trim().split('\n')) {
  const [id, first, last, tone, faces, mix] = line.split('|');
  POOLS[id] = { first: first.split(','), last: last.split(','), tone: tone.split('-').map(Number), faces: faces.split(',').map(Number), mix: Number(mix) };
}

const base = [];
for (const line of N.trim().split('\n')) {
  const [name, short, rating, shirt, trim, shorts, socks, pattern, pool, group] = line.split('|');
  base.push({ id: short.toLowerCase(), name, short, rating: Number(rating), shirt: `#${shirt}`, trim: `#${trim}`, shorts: `#${shorts}`, socks: `#${socks}`, pattern, pool, group, kind: 'nation' });
}
export const LEAGUES = [];
L.trim().split('\n').forEach((line, li) => {
  const [league, lid, power, pool, cities] = line.split('|');
  LEAGUES.push({ id: lid, name: league });
  cities.split(',').forEach((city, i) => {
    const c = COLOURS[(li * 7 + i * 5) % COLOURS.length]; const p = PATTERNS[(li * 3 + i * 4) % PATTERNS.length];
    base.push({
      id: `${lid}${i}`, name: `${city} ${ANIMALS[(li * 5 + i * 7) % ANIMALS.length]}`, short: city.replace(' ', '').slice(0, 3).toUpperCase(),
      rating: Math.max(1, Math.min(5, Number(power) + (i < 2 ? 1 : i < 6 ? 0 : -1))), shirt: `#${c[0]}`, trim: `#${c[1]}`, shorts: `#${i % 3 === 1 ? c[1] : c[0]}`, socks: `#${i % 2 ? c[1] : c[0]}`,
      pattern: p, pool, group: league, league: lid, kind: 'club',
    });
  });
});

// ---------- YOUR CHANGES (saved on the phone) ----------
// store.edits[team id] = { name, short, shirt, trim, shorts, socks, pattern, players: [{ name, number }], captain }
const cache = {};
export function teamById(id) {
  if (!cache[id]) cache[id] = { ...base.find((t) => t.id === id), ...(store.edits[id] || {}) };
  return cache[id];
}
export const TEAMS = base.map((t) => t.id);
export const GROUPS = [...new Set(base.map((t) => t.group))];
export const teamsOf = (group) => base.filter((t) => t.group === group).map((t) => t.id);
export const baseTeam = (id) => base.find((t) => t.id === id);
export function changed(id) { delete cache[id]; }

// ---------- THE SQUAD: 11 players. Number 0 in the list is the goalkeeper, then the penalty takers in order ----------
const NUMBERS = [1, 10, 9, 7, 11, 8, 6, 14, 5, 4, 3];
export function squad(id) {
  const t = teamById(id); const seed = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 99991; const pool = POOLS[baseTeam(id).pool];
  const used = new Set(); const list = [];
  for (let i = 0; i < 11; i++) {
    let name; let k = 0;
    do {
      name = `${pool.first[Math.floor(chance(seed, i * 61 + k * 7) * pool.first.length)]} ${pool.last[Math.floor(chance(seed, i * 53 + 5000 + k * 11) * pool.last.length)]}`; k++;
    } while ((used.has(name) || (k < 30 && used.has(`first ${name.split(' ')[0]}`)) || (k < 60 && used.has(name.split(' ').slice(1).join(' '))) || name.split(' ')[0] === name.split(' ')[1]) && k < 300);
    used.add(name); used.add(`first ${name.split(' ')[0]}`); used.add(name.split(' ').slice(1).join(' '));
    const skill = Math.round(62 + t.rating * 4 + chance(seed, i + 900) * 13 - i * 0.7);
    list.push({ name, number: NUMBERS[i], skill, look: { seed: seed + i * 17, tone: pool.tone, faces: pool.faces, mix: pool.mix } });
  }
  const mine = (store.edits[id] || {}).players;
  if (mine) mine.forEach((p, i) => { if (list[i]) { if (p.name) list[i].name = p.name; if (p.number !== undefined && p.number !== '') list[i].number = p.number; } });
  const captain = (store.edits[id] || {}).captain ?? 1 + Math.floor(chance(seed, 77) * 3);
  list.forEach((p, i) => { p.captain = i === captain; });
  return list;
}
