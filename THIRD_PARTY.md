# 素材和依赖

项目 LICENSE 适用于作者自己的代码。第三方代码和素材保留各自许可，用户导入的照片、音乐和文字不在项目许可内。

- Three.js 0.186.0，MIT。构建脚本将许可全文写入 HTML。
- Great Vibes 英文题字、Cormorant Garamond 拉丁字形和 Noto Serif SC 简体中文字体通过 Fontsource 分发。各字体的版权声明和 SIL Open Font License 随 HTML 内嵌。
- [Mediabunny 1.64.0 源码](https://github.com/Vanilagy/mediabunny/tree/v1.64.0) 用于本地视频编码和封装。未修改其源码，Mozilla Public License 2.0 随 HTML 内嵌，具体版本见 package-lock.json。
- MediaPipe Tasks Vision 0.10.22-rc.20250304 和 Hand Landmarker float16 v1。离线资源沿用原项目的封装、来源与 Apache 2.0 声明，见 src/手部识别/离线资源.js 文件开头。构建的 hands.js 和手势离线版均保留该声明。
- esbuild 0.28.2 为构建依赖。
- 两张示例照片沿用原项目注明的 Yellowstone National Park / NPS / Neal Herbert 公有领域照片 [海登山谷](https://commons.wikimedia.org/wiki/File:Winter,_Hayden_Valley_(24275454214).jpg) 和 [冬日瀑布](https://commons.wikimedia.org/wiki/File:Winter_at_Firehole_Falls_(24232310646).jpg)。第三张明信片由代码绘制。
- 冬夜序曲和题字铃音由 src/music.js 使用 Web Audio 合成。源码包不含外部歌曲录音。构建时可选的 src/opening.mp3 属于自行提供的素材，不在代码许可范围内。
