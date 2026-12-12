const fs=require('node:fs'),esbuild=require('esbuild');
const read=file=>fs.readFileSync(file,'utf8');
const bundle=(file,extra={})=>esbuild.buildSync({entryPoints:['src/'+file],write:false,bundle:true,format:'iife',target:'es2020',minify:true,legalComments:'inline',loader:{'.jpg':'dataurl'},...extra}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const hands=bundle('手势.js',{globalName:'WinterHands'});
const scene=bundle('雪夜.js');
const fonts=[['Script','great-vibes','latin'],['Latin','cormorant-garamond','latin'],['Han','noto-serif-sc','chinese-simplified']];
const css=fonts.map(([family,pkg,set])=>{
 const font=fs.readFileSync('node_modules/@fontsource/'+pkg+'/files/'+pkg+'-'+set+'-400-normal.woff2').toString('base64');
 return '@font-face{font-family:'+family+';font-display:swap;src:url(data:font/woff2;base64,'+font+') format("woff2")}';
}).join('\n');
const notices=['LICENSE','node_modules/three/LICENSE',...fonts.map(f=>'node_modules/@fontsource/'+f[1]+'/LICENSE'),'node_modules/mediabunny/LICENSE'].map(read).join('\n');
// A private soundtrack is optional. Source-only builds retain the original score.
const publicBuild=process.argv.includes('--public');
const song=!publicBuild&&fs.existsSync('src/opening.mp3')?fs.readFileSync('src/opening.mp3').toString('base64'):'';
const player=song?`<audio id="themeAudio" preload="auto" loop autoplay src="data:audio/mpeg;base64,${song}"></audio>
<script id="startAudio">{const a=document.getElementById('themeAudio');a.volume=.72;a.play().catch(()=>{})}</script>`:'';
const html=read('src/页面.html').replace('__PLAYER__',()=>player)
 .replace('__TRACK__',song?'opening':'bell')
 .replace('__CHOICE__',song?'<option value="opening">Only Want You</option>':'').replace('__STYLE__',()=>css+read('src/style.css')).replace('__CODE__',()=>scene).replace('</head>',()=>'<!-- Winter Letters / Three.js / Fonts / Mediabunny https://github.com/Vanilagy/mediabunny/tree/v1.64.0\n'+notices.replace(/-->/g,'-- >')+'-->\n</head>');
fs.mkdirSync('dist',{recursive:true});
for(const [name,data] of Object.entries({'index.html':html.replace('__HANDS__',''),'hands.js':hands,'冬夜星笺-手势离线版.html':html.replace('__HANDS__',()=>'<script id="hand-code">'+hands+'</script>')})){
 fs.writeFileSync('dist/'+name,data); console.log(name,(Buffer.byteLength(data)/1e6).toFixed(2)+' MB');
}

if(publicBuild){
 fs.mkdirSync('download',{recursive:true});
 fs.copyFileSync('dist/index.html','download/Winter-Letters.html');
}
