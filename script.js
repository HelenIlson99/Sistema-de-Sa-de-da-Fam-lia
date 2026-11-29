const STORAGE_KEY = "saudeFamiliaPrototipo_v1";

const dadosIniciais = {
  "ESF 004": {
    "Microárea 04": [
      { id:"r1", nome:"Rua do Campo", google:"Rua José de Almeida" },
      { id:"r2", nome:"Rua São José", google:"Rua São José" },
      { id:"r3", nome:"Avenida Central", google:"Avenida Central" },
      { id:"r4", nome:"Rua das Flores", google:"Rua das Flores" }
    ],
    "Microárea 05": [{id:"r5",nome:"Povoado Lagoa",google:"Povoado Lagoa"}],
    "Microárea 06": [{id:"r6",nome:"Estrada do Jenipapo",google:"Estrada do Jenipapo"}]
  },
  "ESF 002": {"Microárea 02":[{id:"r7",nome:"Rua da Matriz",google:"Rua da Matriz"}]},
  "ESF 007": {"Microárea 07":[{id:"r8",nome:"Rua do Açude",google:"Rua do Açude"}]}
};

const imoveisIniciais = [
  {id:1,esf:"ESF 004",micro:"Microárea 04",ruaId:"r1",endereco:"Rua do Campo, nº 001",tipo:"Residencial",estabelecimento:"",moradores:["Maria de Exemplo","José de Exemplo"]},
  {id:2,esf:"ESF 004",micro:"Microárea 04",ruaId:"r1",endereco:"Rua do Campo, nº 002",tipo:"Comercial",estabelecimento:"Mercadinho Central",moradores:[]},
  {id:3,esf:"ESF 004",micro:"Microárea 04",ruaId:"r1",endereco:"Rua do Campo, nº 003",tipo:"Residencial",estabelecimento:"",moradores:["Ana de Exemplo","Pedro de Exemplo","Lúcia de Exemplo"]},
  {id:4,esf:"ESF 004",micro:"Microárea 04",ruaId:"r1",endereco:"Rua do Campo, nº 004",tipo:"Misto",estabelecimento:"Oficina do Bairro",moradores:["Carlos de Exemplo"]},
  {id:5,esf:"ESF 004",micro:"Microárea 04",ruaId:"r2",endereco:"Rua São José, nº 010",tipo:"Residencial",estabelecimento:"",moradores:["Joana de Exemplo"]},
  {id:6,esf:"ESF 004",micro:"Microárea 04",ruaId:"r3",endereco:"Avenida Central, nº 025",tipo:"Terreno",estabelecimento:"",moradores:[]},
  {id:7,esf:"ESF 004",micro:"Microárea 04",ruaId:"r4",endereco:"Rua das Flores, nº 125",tipo:"Desocupado",estabelecimento:"",moradores:[]}
];

const STORAGE_RUAS = "saudeFamiliaPrototipo_ruas_v1";
function carregarRuas(){
  try{ const s = JSON.parse(localStorage.getItem(STORAGE_RUAS)); if(s && typeof s === "object") return s; }catch{}
  return structuredClone(dadosIniciais);
}
function salvarRuas(){ try{ localStorage.setItem(STORAGE_RUAS, JSON.stringify(ruas)); }catch{} }
const ESF_INICIAL = "ESF 004", POR_PAGINA = 5;
let ruas = carregarRuas();
let paginaImoveis = 1, chavePagina = "", selPagina = null;
let imoveis = carregarDados();
let ruaSelecionada = "r1";
let imovelSelecionado = null;
let termoPesquisa = "";

function carregarDados(){
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    return salvo ? JSON.parse(salvo) : structuredClone(imoveisIniciais);
  } catch {
    return structuredClone(imoveisIniciais);
  }
}
function salvarDados(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(imoveis)); }
function escapar(texto=""){
  return String(texto).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function ruaPorId(id){
  for(const [esf,micros] of Object.entries(ruas)){
    for(const [micro,lista] of Object.entries(micros)){
      const rua=lista.find(r=>r.id===id);
      if(rua) return {...rua,esf,micro};
    }
  }
  return null;
}
function primeiraRua(){ return ruas[esfAtual()]?.[microAtual()]?.[0]?.id ?? null; }
// A lista de ESFs vem do cadastro e da camada de áreas do QGIS (Area.gpkg)
function preencherEsfs(){
  const sel = document.querySelector("#filtro-esf"), atual = sel.value, nomes = new Set(Object.keys(ruas));
  (window.GEO_DATA?.esf?.features || []).forEach(f => f.properties.esf && nomes.add(f.properties.esf));
  Object.keys(window.GEO_DATA?.micros || {}).forEach(e => nomes.add(e));
  const lista = [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
  lista.forEach(e => { ruas[e] ??= {}; });
  sel.innerHTML = lista.map(e => `<option value="${escapar(e)}">${escapar(e)}</option>`).join("");
  sel.value = lista.includes(atual) ? atual : (lista.includes(ESF_INICIAL) ? ESF_INICIAL : lista[0]);
}
function esfAtual(){return document.querySelector("#filtro-esf").value;}
function microAtual(){return document.querySelector("#filtro-micro").value;}
function atualizarMicroareas(){
  const esf=esfAtual(), select=document.querySelector("#filtro-micro");
  const micros=Object.keys(ruas[esf]||{}), anterior=select.value;
  select.innerHTML=micros.map(m=>`<option value="${escapar(m)}">${escapar(m)}</option>`).join("");
  if(micros.includes(anterior)) select.value=anterior;
}
function renderizarArvore(){
  const esf=esfAtual(), micro=microAtual(), destino=document.querySelector("#arvore-territorial");
  const micros=ruas[esf]||{};
  destino.innerHTML=Object.entries(micros).map(([nomeMicro,lista])=>{
    const ruasHtml=lista.map(rua=>{
      const total=imoveis.filter(i=>i.ruaId===rua.id).length;
      return `<button class="tree-street ${rua.id===ruaSelecionada?"selected":""}" data-rua="${rua.id}">
        <i data-lucide="route"></i><span class="street-name">${escapar(rua.nome)}<small>Google Maps: ${escapar(rua.google||"Não informado")}</small></span><span class="street-count">${total} imóveis</span>
      </button>`;
    }).join("");
    return `<div><button class="tree-micro" data-micro="${escapar(nomeMicro)}"><i data-lucide="map"></i>${escapar(nomeMicro)} <span class="street-count">${lista.length} ruas</span></button><div class="tree-children ${nomeMicro===micro?"":"collapsed"}">${ruasHtml}</div></div>`;
  }).join("");
  destino.querySelectorAll("[data-micro]").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelector("#filtro-micro").value=btn.dataset.micro; renderizarTudo();
  }));
  destino.querySelectorAll("[data-rua]").forEach(btn=>btn.addEventListener("click",()=>{
    ruaSelecionada=btn.dataset.rua; imovelSelecionado=null; renderizarTudo();
  }));
  lucide.createIcons();
}
function imoveisDaRua(){
  const rua=ruaPorId(ruaSelecionada);
  if(!rua) return [];
  return imoveis.filter(i=>i.esf===rua.esf && i.micro===rua.micro && i.ruaId===ruaSelecionada);
}
// Quantas linhas cabem na tabela sem precisar rolar (em telas pequenas: 5 por página)
function porPagina(){
  const wrap=document.querySelector(".table-wrap"), cab=wrap?.querySelector("thead");
  if(!wrap||!cab||!matchMedia("(min-width:1101px) and (min-height:600px)").matches||!wrap.clientHeight) return POR_PAGINA;
  return Math.max(3,Math.min(10,Math.floor((wrap.clientHeight-cab.offsetHeight)/42)));
}
function renderizarImoveis(){
  const POR=porPagina(), rua=ruaPorId(ruaSelecionada), lista=document.querySelector("#lista-imoveis");
  const encontrados=imoveisDaRua().filter(i=>{
    if(!termoPesquisa) return true;
    const texto=[i.endereco,i.tipo,i.estabelecimento,...i.moradores,rua?.nome,rua?.google].join(" ").toLowerCase();
    return texto.includes(termoPesquisa);
  });
  // paginação (5 por página)
  const chave=`${ruaSelecionada}|${termoPesquisa}`;
  if(chave!==chavePagina){ chavePagina=chave; paginaImoveis=1; }
  if(imovelSelecionado!==selPagina){ selPagina=imovelSelecionado; const k=encontrados.findIndex(i=>i.id===imovelSelecionado); if(k>=0) paginaImoveis=Math.floor(k/POR)+1; }
  const total=encontrados.length, paginas=Math.max(1,Math.ceil(total/POR));
  paginaImoveis=Math.min(Math.max(1,paginaImoveis),paginas);
  const ini=(paginaImoveis-1)*POR, visiveis=encontrados.slice(ini,ini+POR);
  document.querySelector("#titulo-imoveis").textContent=rua?`Imóveis de ${rua.nome}`:"Imóveis";
  document.querySelector("#contador-imoveis").textContent=`${total} imóveis`;
  document.querySelector("#resumo-tabela").textContent=total?`Mostrando ${ini+1} a ${ini+visiveis.length} de ${total} registros`:"Nenhum registro";
  const vazio=document.querySelector("#sem-imoveis");
  vazio.textContent=rua?"Nenhum imóvel encontrado nesta rua.":'Esta microárea ainda não tem ruas. Use "Novo imóvel" e digite o nome da rua.';
  vazio.classList.toggle("hidden",total>0);
  const pag=document.querySelector("#paginacao");
  pag.innerHTML=paginas>1?`<button data-pag="${paginaImoveis-1}" ${paginaImoveis===1?"disabled":""} aria-label="Página anterior">‹</button>`+Array.from({length:paginas},(_,k)=>`<button data-pag="${k+1}" class="${k+1===paginaImoveis?"ativa":""}">${k+1}</button>`).join("")+`<button data-pag="${paginaImoveis+1}" ${paginaImoveis===paginas?"disabled":""} aria-label="Próxima página">›</button>`:"";
  pag.querySelectorAll("button").forEach(bt=>bt.addEventListener("click",()=>{paginaImoveis=Number(bt.dataset.pag);renderizarImoveis();}));
  lista.innerHTML=visiveis.map(i=>`<tr data-imovel="${i.id}" class="${i.id===imovelSelecionado?"selected":""}">
    <td>${escapar(i.endereco.match(/(\d+[\w-]*)\s*$/)?.[1]||"—")}</td>
    <td>${iconeTipo(i.tipo)} ${escapar(i.tipo)}</td>
    <td>${escapar(i.endereco)}</td><td>${i.moradores.length}</td>
    <td><div class="row-actions"><button class="mini-action" data-acao="ver" data-id="${i.id}" title="Ver detalhes"><i data-lucide="eye"></i></button><button class="mini-action" data-acao="editar" data-id="${i.id}" title="Editar"><i data-lucide="pencil"></i></button><button class="mini-action danger" data-acao="excluir" data-id="${i.id}" title="Excluir imóvel"><i data-lucide="trash-2"></i></button></div></td>

  </tr>`).join("");
  lista.querySelectorAll("tr").forEach(tr=>tr.addEventListener("click",e=>{
    if(e.target.closest("button[data-acao]")) return;
    selecionarImovel(Number(tr.dataset.imovel));
  }));
  lista.querySelectorAll("[data-acao]").forEach(btn=>btn.addEventListener("click",e=>{
    e.stopPropagation(); const id=Number(btn.dataset.id);
    if(btn.dataset.acao==="editar") abrirModalImovel(id);
else if(btn.dataset.acao==="excluir") excluirImovel(id);
else selecionarImovel(id);
  }));
}
function iconeTipo(tipo){
  const icones={Residencial:"house",Comercial:"store",Misto:"building-2",Terreno:"trees",Desocupado:"house"};
  return `<i class="type-icon" data-lucide="${icones[tipo]||"house"}"></i>`;
}
function selecionarImovel(id){imovelSelecionado=id; renderizarImoveis();renderizarDetalhes();}
function renderizarDetalhes(){
  const alvo=document.querySelector("#detalhes-imovel"), i=imoveis.find(x=>x.id===imovelSelecionado), rua=i?ruaPorId(i.ruaId):null;
  if(!i){alvo.innerHTML=`<div class="details-empty"><i data-lucide="mouse-pointer-click"></i><strong>Selecione um imóvel</strong><span>Os dados do imóvel e seus moradores aparecerão aqui.</span></div>`;lucide.createIcons();return;}
  alvo.innerHTML=`<div class="property-summary"><div class="property-symbol">${iconeTipo(i.tipo)}</div><div class="property-info"><h3>${escapar(i.endereco)}</h3><p>${escapar(i.tipo)}${i.estabelecimento?` • ${escapar(i.estabelecimento)}`:""}</p><p>${escapar(rua?.nome||"Rua não identificada")}</p><p class="maps-name">Google Maps: ${escapar(rua?.google||"Não informado")}</p><p class="maps-name">${i.lat!=null?`Localização: ${Number(i.lat).toFixed(5)}, ${Number(i.lng).toFixed(5)}`:"Sem localização no mapa (edite o imóvel para marcar)"}</p></div></div>
    <div class="detail-actions"><button class="button button-primary" id="editar-detalhe"><i data-lucide="pencil"></i> Editar imóvel</button><button class="button button-light" id="adicionar-morador"><i data-lucide="user-plus"></i> Adicionar morador</button></div>
    <div class="resident-heading"><strong>Moradores (${i.moradores.length})</strong></div>
    <div class="resident-list">${i.moradores.length?i.moradores.map((nome,index)=>`<div class="resident-item"><div class="resident-avatar"><i data-lucide="user-round"></i></div><span>${escapar(nome)}</span><button title="Remover morador" data-remover-morador="${index}"><i data-lucide="user-round-x"></i></button></div>`).join(""):`<p class="no-residents">Nenhum morador cadastrado neste imóvel.</p>`}</div>`;
  document.querySelector("#editar-detalhe").addEventListener("click",()=>abrirModalImovel(i.id));
  document.querySelector("#adicionar-morador").addEventListener("click",()=>abrirModalMorador(i.id));
  alvo.querySelectorAll("[data-remover-morador]").forEach(btn=>btn.addEventListener("click",()=>{
    const idx=Number(btn.dataset.removerMorador);
    if(confirm(`Remover ${i.moradores[idx]} deste imóvel?`)){i.moradores.splice(idx,1);salvarDados();renderizarTudo();mostrarToast("Morador removido do imóvel.");}
  }));
  lucide.createIcons();
}
function renderizarTudo(){renderizarArvore();renderizarImoveis();renderizarDetalhes();atualizarMapa();}
function preencherRuasModal(){
  const esf=esfAtual(),micro=microAtual(),lista=ruas[esf]?.[micro]||[];
  document.querySelector("#lista-ruas").innerHTML=lista.map(r=>`<option value="${escapar(r.nome)}"></option>`).join("");
}
function abrirModalImovel(id=null){
  preencherRuasModal();
  const i=imoveis.find(x=>x.id===id);
  document.querySelector("#titulo-modal").textContent=i?"Editar imóvel":"Novo imóvel";
  document.querySelector("#imovel-id").value=i?.id||"";
  document.querySelector("#imovel-rua").value=ruaPorId(i?.ruaId||ruaSelecionada)?.nome||"";
  document.querySelector("#imovel-endereco").value=i?.endereco||"";
  document.querySelector("#imovel-tipo").value=i?.tipo||"Residencial";
  document.querySelector("#imovel-estabelecimento").value=i?.estabelecimento||"";
  definirLocalModal(i?.lat,i?.lng);
  document.querySelector("#modal-imovel").showModal();lucide.createIcons();
}
function abrirModalMorador(id){
  const i=imoveis.find(x=>x.id===id); if(!i)return;
  document.querySelector("#morador-imovel-id").value=id;
  document.querySelector("#morador-contexto").textContent=`Imóvel: ${i.endereco}`;
  document.querySelector("#morador-nome").value="";
  document.querySelector("#modal-morador").showModal();
}
function mostrarToast(msg){
  const toast=document.querySelector("#toast");toast.textContent=msg;toast.classList.add("show");
  clearTimeout(mostrarToast.timer);mostrarToast.timer=setTimeout(()=>toast.classList.remove("show"),2600);
}
function trocarSecao(secao){
  const inicio=document.querySelector("#inicio"), outra=document.querySelector("#outra-secao");
  const nomes={mapa:"Mapa territorial",cadastros:"Cadastros",relatorios:"Relatórios",configuracoes:"Configurações"};
  if(secao==="inicio"){inicio.classList.remove("hidden");outra.classList.add("hidden");setTimeout(()=>mapa&&mapa.invalidateSize(),50);}
  else{inicio.classList.add("hidden");outra.classList.remove("hidden");document.querySelector("#titulo-outra-secao").textContent=nomes[secao]||"Área em preparação";}
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.section===secao));
}
document.addEventListener("DOMContentLoaded",()=>{
  mesclarCamadasSalvas();
  document.querySelector("#btn-importar").addEventListener("click", () => document.querySelector("#arquivo-camada").click());
  document.querySelector("#arquivo-camada").addEventListener("change", e => { const f = e.target.files[0]; if(f) importarCamada(f); e.target.value = ""; });
  document.querySelector("#btn-camadas-originais").addEventListener("click", restaurarCamadasOriginais);
  window.addEventListener("resize",()=>renderizarImoveis());
  preencherEsfs();
  atualizarMicroareas();
  document.querySelector("#filtro-esf").addEventListener("change",()=>{atualizarMicroareas();ruaSelecionada=primeiraRua();imovelSelecionado=null;renderizarTudo();});
  document.querySelector("#filtro-micro").addEventListener("change",()=>{ruaSelecionada=primeiraRua();imovelSelecionado=null;renderizarTudo();});
  document.querySelector("#btn-limpar").addEventListener("click",()=>{document.querySelector("#pesquisa-geral").value="";termoPesquisa="";chaveMapaAtual=null;renderizarTudo();});
  document.querySelector("#btn-backup").addEventListener("click", fazerBackup);
  document.querySelector("#btn-restaurar").addEventListener("click", () => document.querySelector("#arquivo-backup").click());
  document.querySelector("#arquivo-backup").addEventListener("change", e => {
  const arquivo = e.target.files[0];
  if(arquivo) restaurarBackup(arquivo);
  e.target.value = "";   // permite escolher o mesmo arquivo outra vez
});
  document.querySelector("#btn-marcar-local").addEventListener("click",iniciarMarcacao);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")terminarMarcacao(null);});
  document.querySelector("#btn-novo-imovel").addEventListener("click",()=>abrirModalImovel());
  document.querySelectorAll("[data-fechar-modal]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
  document.querySelector("#form-imovel").addEventListener("submit",e=>{
    e.preventDefault();
    const id=document.querySelector("#imovel-id").value;
    const nomeRua=document.querySelector("#imovel-rua").value.trim(), esf=esfAtual(), micro=microAtual();
    if(!nomeRua||!esf||!micro){mostrarToast("Escolha a ESF, a microárea e informe a rua.");return;}
    const listaRuas=((ruas[esf]??={})[micro]??=[]);
    let rua=listaRuas.find(r=>r.nome.toLowerCase()===nomeRua.toLowerCase());
    if(!rua){rua={id:"r"+Date.now(),nome:nomeRua,google:""};listaRuas.push(rua);salvarRuas();}   // rua nova: cria na microárea
    const ruaId=rua.id;
    const registro={id:id?Number(id):Date.now(),esf,micro,ruaId,endereco:document.querySelector("#imovel-endereco").value.trim(),tipo:document.querySelector("#imovel-tipo").value,estabelecimento:document.querySelector("#imovel-estabelecimento").value.trim(),moradores:[],lat:numeroOuNull("#imovel-lat"),lng:numeroOuNull("#imovel-lng")};
    if(id){const antigo=imoveis.find(x=>x.id===Number(id));registro.moradores=antigo.moradores;Object.assign(antigo,registro);}
    else imoveis.push(registro);
    ruaSelecionada=ruaId;imovelSelecionado=registro.id;salvarDados();document.querySelector("#modal-imovel").close();renderizarTudo();mostrarToast(id?"Imóvel atualizado.":"Imóvel cadastrado.");
  });
  document.querySelector("#form-morador").addEventListener("submit",e=>{
    e.preventDefault();const id=Number(document.querySelector("#morador-imovel-id").value);
    const i=imoveis.find(x=>x.id===id),nome=document.querySelector("#morador-nome").value.trim();
    if(i&&nome){i.moradores.push(nome);salvarDados();imovelSelecionado=id;document.querySelector("#modal-morador").close();renderizarTudo();mostrarToast("Morador adicionado.");}
  });
  document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>trocarSecao(b.dataset.section)));
  document.querySelector("#voltar-inicio").addEventListener("click",()=>trocarSecao("inicio"));
  document.querySelector("#btn-sair").addEventListener("click",()=>mostrarToast("Login será implementado em uma próxima etapa."));
  renderizarTudo();lucide.createIcons();
  iniciarMapa();
});


/* =====================================================================
   MAPA (Leaflet) com as camadas exportadas do QGIS
   Arquivos em /data (GeoJSON, EPSG:4674 tratado como WGS84):
   - municipio.geojson          limite de Nossa Senhora das Dores
   - areas_esf.geojson          limites das ESFs (campo "esf")
   - microareas_esf004.geojson  microáreas da ESF 004
   - microareas_esf002.geojson  microárea da ESF 002
   ===================================================================== */
// O arquivo Micro_02.gpkg não tem o campo "Microárea"; por isso o nome é definido aqui.
const MICRO_PADRAO_DA_ESF = { "ESF 002": "Microárea 02" };
// No Micro_04.gpkg o registro id 100 é "ESF 003" (área vizinha, não é microárea da ESF 004).
const ID_OUTRA_ESF = 100;

let mapa = null, geo = { municipio: null, esf: null, micros: {} };
let camadaEsf = null, camadaMicros = null, camadaImoveis = null, chaveMapaAtual = null, ultimoImovelMapa = null, marcando = false;

function nomeMicro(props, esf){
  if(props.microarea === ID_OUTRA_ESF) return null;
  if(props.microarea != null) return "Microárea " + String(props.microarea).padStart(2, "0");
  return MICRO_PADRAO_DA_ESF[esf] || null;
}
function statusMapa(msg, erro=false){
  const el = document.querySelector("#map-status");
  el.textContent = msg; el.classList.toggle("erro", erro);
}
function iniciarMapa(){
  const alvo = document.querySelector("#mapa-leaflet");
  if(typeof L === "undefined"){ statusMapa("O Leaflet não carregou. Verifique a conexão com a internet e recarregue a página.", true); return; }
  if(!window.GEO_DATA){ statusMapa("Arquivo data/geo-data.js não encontrado. Confira se a pasta data/ está junto do index.html.", true); return; }
  mapa = L.map(alvo, { zoomControl: true }).setView([-10.49, -37.19], 13);
  // Fundos de mapa sem chave de API. O usuário alterna pelo botão de camadas (canto superior direito).
  let avisouTile = false;
  const aoErrar = () => { if(!avisouTile){ avisouTile = true; statusMapa("Este fundo está indisponível (sem internet ou bloqueado). Tente outro no botão de camadas.", true); } };
  const fundo = (url, attr, extra={}) => L.tileLayer(url, { maxZoom: 19, attribution: attr, ...extra }).on("tileerror", aoErrar);
  const ruasEsri = fundo("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", "Tiles &copy; Esri");
  const satelite = fundo("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", "Tiles &copy; Esri, Maxar, Earthstar Geographics");
  const osm = fundo("https://tile.openstreetmap.org/{z}/{x}/{y}.png", "&copy; Colaboradores do OpenStreetMap");
  ruasEsri.addTo(mapa);
  L.control.layers({ "Ruas": ruasEsri, "Satélite": satelite, "OpenStreetMap": osm }, null, { position: "topright" }).addTo(mapa);
  mapa.on("click", e => terminarMarcacao(e.latlng));
  new ResizeObserver(() => mapa.invalidateSize()).observe(alvo);
  geo = window.GEO_DATA;
  L.geoJSON(geo.municipio, { interactive: false, style: { color: "#7b8794", weight: 1.5, dashArray: "4 4", fill: false } }).addTo(mapa);
  incluirMicroareasNosFiltros();
  setTimeout(() => { mapa.invalidateSize(); chaveMapaAtual = null; atualizarMapa(); }, 250);
  if(!document.querySelector("#map-status").classList.contains("erro")) statusMapa("Limites carregados do QGIS");
  chaveMapaAtual = null; atualizarMapa();
}
// Garante que toda microárea que existe no mapa também apareça nos filtros e na árvore.
function incluirMicroareasNosFiltros(){
  preencherEsfs();
  for(const [esf, fc] of Object.entries(geo.micros)){
    ruas[esf] = ruas[esf] || {};
    fc.features.forEach(f => { const n = nomeMicro(f.properties, esf); if(n && !ruas[esf][n]) ruas[esf][n] = []; });
    const ordenado = {};
    Object.keys(ruas[esf]).sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })).forEach(k => ordenado[k] = ruas[esf][k]);
    ruas[esf] = ordenado;
  }
  atualizarMicroareas(); renderizarTudo();
}
function atualizarMapa(){
  if(!mapa || !geo.esf) return;
  const esf = esfAtual(), micro = microAtual();
  if(camadaEsf) mapa.removeLayer(camadaEsf);
  if(camadaMicros) mapa.removeLayer(camadaMicros);

  // Limite da ESF (a atual em verde, as demais discretas)
  camadaEsf = L.geoJSON(geo.esf, {
    interactive: false,
    style: f => f.properties.esf === esf
      ? { color: "#1d9956", weight: 3, fillColor: "#1d9956", fillOpacity: .04 }
      : { color: "#a5b0bc", weight: 1, dashArray: "3 4", fillOpacity: 0 }
  }).addTo(mapa);

  // Microáreas da ESF selecionada
  let selecionada = null;
  if(geo.micros[esf]){
    camadaMicros = L.geoJSON(geo.micros[esf], {
      style: f => {
        const n = nomeMicro(f.properties, esf);
        if(!n) return { color: "#9aa5b1", weight: 1, dashArray: "3 4", fillColor: "#cfd6de", fillOpacity: .15 };
        return n === micro
          ? { color: "#1766c5", weight: 3, fillColor: "#2777d7", fillOpacity: .35 }
          : { color: "#5f93d1", weight: 1.5, fillColor: "#9bbfe8", fillOpacity: .22 };
      },
      onEachFeature: (f, layer) => {
        const p = f.properties, n = nomeMicro(p, esf);
        if(!n){ layer.bindTooltip("Fora da ESF (área vizinha)", { sticky: true }); layer.options.interactive = false; return; }
        const info = `<strong>${escapar(n)}</strong><br>ACS: ${escapar(p.ACS || "—")}<br>Domicílios: ${p.domicilios ?? "—"}<br>Habitantes: ${p.habitantes ?? "—"}`;
        if(n === micro){ selecionada = layer; layer.bindTooltip(escapar(n), { permanent: true, direction: "center", className: "rotulo-micro" }); layer.bindPopup(info); }
        else layer.bindTooltip(info, { sticky: true });
        layer.on("click", () => {
          if(marcando || n === micro) return;
          document.querySelector("#filtro-micro").value = n;
          ruaSelecionada = ruas[esf][n][0]?.id; imovelSelecionado = null; renderizarTudo();
        });
      }
    }).addTo(mapa);
  }

  // Imóveis com coordenadas
  if(camadaImoveis) mapa.removeLayer(camadaImoveis);
  camadaImoveis = L.layerGroup(imoveis.filter(i => i.esf === esf && i.micro === micro && i.lat != null && i.lng != null).map(i => {
    const sel = i.id === imovelSelecionado;
    return L.circleMarker([i.lat, i.lng], { radius: sel ? 10 : 7, color: "#fff", weight: 2, fillColor: sel ? "#f59f00" : "#19834d", fillOpacity: 1 })
      .bindTooltip(escapar(i.endereco))
      .on("click", e => { if(marcando) return; L.DomEvent.stopPropagation(e); ruaSelecionada = i.ruaId; imovelSelecionado = i.id; renderizarTudo(); });
  })).addTo(mapa);

  // Só reenquadra quando a ESF/microárea muda (não a cada cadastro salvo)
  const chave = esf + "|" + micro;
  if(chave !== chaveMapaAtual){
    chaveMapaAtual = chave;
    const alvo = selecionada ? selecionada.getBounds() : camadaEsf.getBounds();
    if(alvo.isValid()) mapa.fitBounds(alvo, { padding: [24, 24], maxZoom: 17 });
  }
  centralizarNoImovel();
}

// Imóvel selecionado com coordenadas: centraliza o mapa nele
function centralizarNoImovel(){
  if(imovelSelecionado === ultimoImovelMapa) return;
  ultimoImovelMapa = imovelSelecionado;
  const i = imoveis.find(x => x.id === imovelSelecionado);
  if(mapa && i && i.lat != null) mapa.setView([i.lat, i.lng], Math.max(mapa.getZoom(), 17));
}

/* ===== Marcar a localização de um imóvel clicando no mapa ===== */
function numeroOuNull(seletor){ const v = parseFloat(document.querySelector(seletor).value); return Number.isFinite(v) ? v : null; }
function definirLocalModal(lat, lng){
  const ok = lat !== undefined && lat !== null && lat !== "";
  document.querySelector("#imovel-lat").value = ok ? lat : "";
  document.querySelector("#imovel-lng").value = ok ? lng : "";
  document.querySelector("#imovel-local").textContent = ok ? `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}` : "Não marcada";
}
function iniciarMarcacao(){
  if(!mapa){ mostrarToast("O mapa ainda não carregou."); return; }
  marcando = true;
  document.querySelector("#modal-imovel").close();
  document.querySelector("#mapa-leaflet").style.cursor = "crosshair";
  statusMapa("Clique no mapa para marcar o imóvel (Esc cancela).");
  document.querySelector("#mapa").scrollIntoView({ behavior: "smooth", block: "center" });
}
function terminarMarcacao(latlng){
  if(!marcando) return;
  marcando = false; mapa.closePopup();
  document.querySelector("#mapa-leaflet").style.cursor = "";
  statusMapa("Limites carregados do QGIS");
  if(latlng) definirLocalModal(latlng.lat.toFixed(6), latlng.lng.toFixed(6));
  document.querySelector("#modal-imovel").showModal();
}
//Função excluirImovel
function excluirImovel(id){
  const i = imoveis.find(x => x.id === id);
  if(!i) return;
  if(!confirm(`Excluir o imóvel "${i.endereco}"? Esta ação não pode ser desfeita.`)) return;
  imoveis = imoveis.filter(x => x.id !== id);        // tira o imóvel da lista
  if(imovelSelecionado === id) imovelSelecionado = null;  // limpa o painel de detalhes
  salvarDados();                                      // grava no navegador
  renderizarTudo();                                   // atualiza tabela, detalhes e mapa
  mostrarToast("Imóvel excluído.");
}
if(typeof lucide !== "undefined") lucide.createIcons();

// Função Fazer Backup
function fazerBackup(){
  const copia = { versao: 1, geradoEm: new Date().toISOString(), imoveis, ruas };
  const blob = new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `backup-saude-familia-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  mostrarToast("Backup gerado.");
}

async function restaurarBackup(arquivo){
  try{
    const dados = JSON.parse(await arquivo.text());
    const valido = Array.isArray(dados.imoveis) && dados.ruas && typeof dados.ruas === "object"
      && dados.imoveis.every(i => i && typeof i.endereco === "string" && Array.isArray(i.moradores));
    if(!valido) throw new Error("formato");
    if(!confirm(`Restaurar o backup de ${dados.geradoEm?.slice(0, 10) || "data desconhecida"}? Os dados atuais serão substituídos.`)) return;
    imoveis = dados.imoveis;
    ruas = dados.ruas;
    salvarDados(); salvarRuas();                  // grava no navegador
    imovelSelecionado = null;
    if(window.GEO_DATA) incluirMicroareasNosFiltros();   // refaz ESFs e microáreas do QGIS
    else { preencherEsfs(); atualizarMicroareas(); }
    ruaSelecionada = primeiraRua();
    renderizarTudo();
    mostrarToast("Backup restaurado.");
  }catch{
    alert("Este arquivo não é um backup válido do sistema.");
  }
}

//Importar Camada
const STORAGE_CAMADAS = "saudeFamiliaPrototipo_camadas_v1";
let camadas = lerCamadasSalvas();   // camadas importadas

function lerCamadasSalvas(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_CAMADAS)) || {}; }catch{ return {}; }
}
function salvarCamadas(){
  try{ localStorage.setItem(STORAGE_CAMADAS, JSON.stringify(camadas)); return true; }
  catch{ return false; }   // arquivo grande demais para o navegador
}
// Coloca as camadas importadas por cima das que vieram do geo-data.js
function mesclarCamadasSalvas(){
  window.GEO_DATA = window.GEO_DATA || { municipio: null, esf: null, micros: {} };
  if(camadas.municipio) GEO_DATA.municipio = camadas.municipio;
  if(camadas.esf) GEO_DATA.esf = camadas.esf;
  Object.assign(GEO_DATA.micros, camadas.micros || {});
}
// procura um campo pelo nome, sem diferenciar maiúsculas de minúsculas
function pegar(p, nomes){
  for(const n of nomes){
    const k = Object.keys(p || {}).find(x => x.toLowerCase() === n);
    if(k && p[k] !== null && p[k] !== "") return p[k];
  }
  return null;
}
function soNumero(v){ const n = String(v ?? "").match(/\d+/)?.[0]; return n === undefined ? null : Number(n); }
function nomeEsf(v){ const n = soNumero(v); return n === null ? null : "ESF " + String(n).padStart(3, "0"); }
function poligonosOk(fc){   // só polígonos, em graus (EPSG:4326)
  if(fc?.type !== "FeatureCollection" || !fc.features?.length) return false;
  let ok = true;
  const ver = a => Array.isArray(a[0]) ? a.forEach(ver) : ((Math.abs(a[0]) <= 180 && Math.abs(a[1]) <= 90) || (ok = false));
  fc.features.forEach(f => ["Polygon", "MultiPolygon"].includes(f.geometry?.type) ? ver(f.geometry.coordinates) : (ok = false));
  return ok;
}
async function importarCamada(arquivo){
  let fc;
  try{ fc = JSON.parse(await arquivo.text()); }catch{ alert("Arquivo inválido: não é um GeoJSON."); return; }
  if(!poligonosOk(fc)){ alert("O arquivo precisa ser um GeoJSON só de polígonos, em coordenadas geográficas (EPSG:4326)."); return; }
  const tipo = prompt("Que camada é esta?\n1 = Limite do município\n2 = Limites das ESFs\n3 = Microáreas de uma ESF");
  if(tipo === "1") camadas.municipio = fc;
  else if(tipo === "2"){
    fc.features.forEach(f => f.properties = { ...f.properties, esf: nomeEsf(pegar(f.properties, ["esf", "área", "area", "nome", "id"])) });
    if(fc.features.some(f => !f.properties.esf)){ alert("Não encontrei o campo com o nome ou número da ESF (esf, Área, nome ou id)."); return; }
    camadas.esf = fc;
  }else if(tipo === "3"){
    const esf = nomeEsf(prompt("Número da ESF dessas microáreas (ex.: 4):"));
    if(!esf) return;
    fc.features.forEach(f => { const p = f.properties || {};
      f.properties = { ...p, esf, microarea: soNumero(pegar(p, ["microarea", "microárea"])), ACS: pegar(p, ["acs"]), domicilios: pegar(p, ["domicilios", "domicílios"]), habitantes: pegar(p, ["habitantes"]) }; });
    if(fc.features.every(f => f.properties.microarea === null)){ alert("Não encontrei o campo com o número da microárea (Microárea)."); return; }
    (camadas.micros ??= {})[esf] = fc;
  }else return;
  if(!salvarCamadas()){ alert("A camada é grande demais para guardar no navegador."); return; }
  alert("Camada importada! A página será recarregada.");
  location.reload();
}
function restaurarCamadasOriginais(){
  if(!confirm("Voltar às camadas originais do QGIS (data/geo-data.js)? As camadas importadas serão removidas.")) return;
  localStorage.removeItem(STORAGE_CAMADAS);
  location.reload();
}