/* 手脚动画（网格变形）用哪个图片目录：跟游戏的 img 参数一样（网站 ../images/illus/，桌面版 ../assets/dolls/） */
(function () { var m = /[?&]img=([^&]+)/.exec(location.search); window.BDD_WARP_BASE = m ? decodeURIComponent(m[1]) : '../images/illus/'; window.BDD_WARP_SIZE = 256; })();
