// Reserve the calligraphic face for the animated greeting.
const family='Latin,Han,"Songti SC","Noto Serif CJK SC",serif';
export const letterFont=size=>`${size}px ${family}`;
export const letteringReady=Promise.all([
 document.fonts.load('100px Script','Merry Christmas'),
 document.fonts.load('32px Latin','Merry Christmas'),
 document.fonts.load('32px Han','冬夜星笺')
]).catch(()=>{}); // Keep system serif fallbacks if a font cannot load.
