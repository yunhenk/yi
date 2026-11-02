/*
 * GitHub Pages 静态部署默认使用相对 API 路径，并自动探测大气噪声服务。
 * 若以后接入独立随机数 API，可把 apiBase 改为完整地址，并允许本站跨域请求。
 */
window.XUANSHU_CONFIG = {
  apiBase: './',
  randomOrg: 'auto',
};
