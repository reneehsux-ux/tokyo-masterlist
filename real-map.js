// Real street map: OpenStreetMap data served by OpenFreeMap (free, no key), drawn by MapLibre under the Leaflet pins.
// The colors come from the page's own tokens. If the map can't load, the page falls back to its drawn map.
(function(){
const GL="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js";
const BRIDGE="https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js";
const TILES="https://tiles.openfreemap.org/planet",FONTS="https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const WAIT=8000; // ms before showing the drawn map; the real one still takes over if it arrives later

const REG=["Noto Sans Regular"],BOLD=["Noto Sans Bold"];
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const z=(...s)=>["interpolate",["exponential",1.5],["zoom"],...s];
const cls=(...c)=>["match",["get","class"],c,true,false];
const EN=["coalesce",["get","name:en"],["get","name_en"],["get","name:latin"],["get","name"]];
// English name, with the Japanese one under it to match against signs
const JA=["case",["any",["!",["has","name"]],["==",EN,["get","name"]]],["format",EN,{}],
 ["format",EN,{},"\n",{},["get","name"],{"font-scale":.85}]];
const BOTH=["step",["zoom"],["format",EN,{}],14,JA];

// Zooms here are MapLibre's, one lower than Leaflet's
function style(){
 const land=css("--land"),water=css("--water"),ink=css("--ink"),muted=css("--muted");
 const park="#dfeed3",green="#e8f2de",building="#e8e6ef",edge="#dcd9e6",road="#fff",main="#fff7e6",mainEdge="#e8dcc4",rail="#b9b7c9",parkInk="#3d6426",waterInk="#33658a";
 const halo={"text-halo-color":land,"text-halo-width":1.5};
 const line=(id,filter,color,width,more={})=>Object.assign({id,type:"line",source:"osm","source-layer":"transportation",filter,
  layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":color,"line-width":width}},more);
 const fill=(id,layer,color,filter,more={})=>Object.assign({id,type:"fill",source:"osm","source-layer":layer,paint:{"fill-color":color}},filter?{filter}:{},more);
 const big=cls("motorway","trunk","primary"),mid=cls("secondary","tertiary"),small=cls("minor","service"),path=cls("path","track");
 const notStation=["match",["get","class"],["railway","bus","parking","bicycle_parking","entrance","toilets","office","police","school","waste_basket"],false,true],rank=["to-number",["get","rank"],99];
 const text=(id,layer,filter,layout,paint,more={})=>Object.assign({id,type:"symbol",source:"osm","source-layer":layer,filter,
  layout:Object.assign({"text-font":REG,"text-max-width":8,"text-padding":4},layout),paint:Object.assign({},halo,paint)},more);
 return {version:8,glyphs:FONTS,sources:{osm:{type:"vector",url:TILES}},layers:[
  {id:"land",type:"background",paint:{"background-color":land}},
  fill("green","landcover",green,cls("wood","grass")),
  fill("campus","landuse","#f1eef7",cls("school","university","hospital")),
  fill("cemetery","landuse",green,cls("cemetery","pitch","stadium","zoo","theme_park")),
  fill("park","park",park),
  fill("water","water",water),
  {id:"stream",type:"line",source:"osm","source-layer":"waterway",paint:{"line-color":water,"line-width":z(10,.5,16,5)}},
  fill("building","building",building,null,{minzoom:13,paint:{"fill-color":building,"fill-outline-color":edge,"fill-opacity":["interpolate",["linear"],["zoom"],13,0,14,1]}}),
  line("path",path,"#d3cede",z(14,.6,18,3),{minzoom:14,paint:{"line-color":"#cbc6d8","line-width":z(14,.6,18,3),"line-dasharray":[2,1.5]}}),
  line("small-edge",small,edge,z(13,1,18,16),{minzoom:13}),
  line("mid-edge",mid,edge,z(10,1,14,5,18,24),{minzoom:10}),
  line("big-edge",big,mainEdge,z(7,1,14,7.5,18,30),{minzoom:7}),
  line("small",small,road,z(13,.4,18,13),{minzoom:13}),
  line("mid",mid,road,z(10,.4,14,3.6,18,21),{minzoom:10}),
  line("big",big,main,z(7,.5,14,6,18,27),{minzoom:7}),
  line("rail",cls("rail","transit"),rail,z(9,.7,14,1.6,18,4),{minzoom:9,layout:{"line-join":"round"}}),
  text("street-names","transportation_name",["any",big,mid,small],{"symbol-placement":"line","text-field":EN,"text-size":11},{"text-color":muted,"text-halo-color":"#fff"},{minzoom:14.5}),
  text("water-names","water_name",["==",["geometry-type"],"Point"],{"text-field":EN,"text-size":12,"text-letter-spacing":.05},{"text-color":waterInk,"text-halo-color":water}),
  text("park-names","park",["has","rank"],{"text-field":BOTH,"text-size":11},{"text-color":parkInk},{minzoom:13}),
  text("poi-names","poi",["all",notStation,["has","name"],["<=",rank,["step",["zoom"],3,15,8,16,25,17,999]]],
   {"text-field":BOTH,"text-size":11,"symbol-sort-key":rank},{"text-color":["match",["get","class"],["park","garden","zoo"],parkInk,muted]},{minzoom:14}),
  {id:"station-dots",type:"circle",source:"osm","source-layer":"poi",minzoom:13,filter:["all",["==",["get","class"],"railway"],["match",["get","subclass"],["station","halt","subway"],true,false],["has","name:en"]],
   paint:{"circle-radius":z(12,2.5,16,5),"circle-color":"#fff","circle-stroke-color":ink,"circle-stroke-width":1.5}},
  text("station-names","poi",["all",["==",["get","class"],"railway"],["match",["get","subclass"],["station","halt","subway"],true,false],["has","name:en"]],
   {"text-field":BOTH,"text-font":BOLD,"text-size":z(12,10.5,16,13),"text-anchor":"top","text-offset":[0,.6],"symbol-sort-key":rank},{"text-color":ink},{minzoom:12}),
  text("area-names","place",cls("suburb","quarter","neighbourhood"),{"text-field":EN,"text-size":12,"text-letter-spacing":.04},{"text-color":muted},{minzoom:11,maxzoom:14}),
  text("city-names","place",cls("city","town"),{"text-field":EN,"text-font":BOLD,"text-size":z(6,11,12,15)},{"text-color":ink},{maxzoom:12})
 ]}}

const load=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});

// onReal: first tile is in, hide the drawn map. onDrawn: use the drawn map.
window.realMap=function(map,onReal,onDrawn){
 let real=false;const drawn=()=>{if(!real)onDrawn()},timer=setTimeout(drawn,WAIT),fail=()=>{clearTimeout(timer);drawn()};
 load(GL).then(()=>load(BRIDGE)).then(()=>{
  const layer=L.maplibreGL({style:style(),pane:"real",interactive:false,fadeDuration:0}).addTo(map),gl=layer.getMaplibreMap();
  gl.on("sourcedata",e=>{if(!real&&e.tile&&e.tile.state==="loaded"){real=true;clearTimeout(timer);onReal()}});
  gl.on("error",()=>{}); // one missing tile is not worth an error; the timer covers a map that never comes
  // Only a backdrop: screen readers get the pins and the list instead
  gl.getContainer().setAttribute("aria-hidden","true");const cv=gl.getCanvas();cv.removeAttribute("tabindex");cv.removeAttribute("role");cv.removeAttribute("aria-label");
  window.REALGL=gl;
 }).catch(fail)};
})();
