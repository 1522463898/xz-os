# XZ·OS 个人主页

一个使用纯 HTML5、CSS3 和 JavaScript 构建的深色系个人主页，带星空背景、头像光晕和打字机效果，完全响应式，无需数据库。

## 页面内容

- **首页**：QQ 头像（自动获取）、站点名、签名与打字机动画
- **关于**：个人简介、联系方式（1522463898@qq.com、QQ 群 535414127）
- **友链**：lucky 学习笔记分享
- **网站展示**：MC 建筑工具箱、MC 建筑分享站、XZ 论坛博客、XZIM 即时通讯
- **页脚**：XZ·OS

## 目录结构

```
个人主页/
├── index.html      # 主页面（所有内容都在这里改）
├── style.css       # 样式
├── script.js       # 打字机、导航交互
├── LICENSE
└── README.md
```

## 本地预览

直接双击 `index.html` 用浏览器打开即可。

## 部署到 Ubuntu 26 + PHP 8.2

页面本身是纯静态的，Nginx 直接托管就行；PHP 8.2 只是服务器环境，不需要额外写 PHP 代码。

```bash
sudo apt update
sudo apt install -y nginx php8.2-fpm
sudo mkdir -p /var/www/xzos
sudo cp -r ./* /var/www/xzos/
sudo chown -R www-data:www-data /var/www/xzos
```

Nginx 站点配置 `/etc/nginx/sites-available/xzos`：

```nginx
server {
    listen 80;
    server_name xiaozhouweb.com;

    root /var/www/xzos;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
    }
}
```

启用并重载：

```bash
sudo ln -s /etc/nginx/sites-available/xzos /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

如需 HTTPS，可再执行 `sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx -d 你的域名`。

## 常用修改

- **头像**：改 `index.html` 里 `q.qlogo.cn/headimg_dl?dst_uin=1522463898` 的 QQ 号即可自动取头像
- **联系方式**：搜索 `1522463898@qq.com` 替换邮箱；QQ 群号 535414127，邀请链接在 `qm.qq.com/q/nATEioyb9S`
- **友链 / 网站展示**：在对应 `<section>` 里增删卡片
- **打字词**：改 `script.js` 里的 `const roles = [...]`

## 说明

- 头像来自 QQ 头像接口，若对方设置了好友可见，公开访问时可能返回默认头像。
- 字体和图标走 CDN（Font Awesome、Google Fonts），国内访问慢时可自行本地化。

## 开源协议

本项目基于 [MIT](LICENSE) 协议。
