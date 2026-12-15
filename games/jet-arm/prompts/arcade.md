# The arcade: prompts for the website, the menus and this repository

> These were sent to Claude Code (model: Claude Opus 5.5), in Chinese. Each is quoted as sent, with an English translation.

> 我现在已经做了三款游戏，我想要将其用一个域名部署到一个网站中给大家游玩，有没有好的方法给我，我希望成本尽量低

*Translation: "I have made three games and want to put them on one website, under one domain, for people to play. Is there a good way to do it? I want the cost as low as possible."*

> 好，做首页

*Translation: "Good, make the home page."*

> 请指导我让你连接上我的cloudflare并完成部署

*Translation: "Guide me through connecting you to my Cloudflare account and finish the deployment."*

> 添加一些功能，每一个游戏都需要能暂停 返回主界面，主界面可以选择游戏，然后赛车场景因为有多个场景，所以应该可以选择进入哪一个的界面，请计划好所有界面的逻辑并完成上线。域名我稍后再给出

*Translation: "Add some features: every game must be able to pause and go back to the home screen; the home screen lets you choose a game; and since the racing game has several courses, there should be a screen to choose which one to enter. Plan the logic of every screen and put it live. I will give the domain later."*

> 把这个项目现在做成的这个游戏，连同之前的做出来的这个几个游戏一起都放到网站上，并且把它们的代码和对应做出来的 prompt 都整理好并放到一个 GitHub 仓库里面，开源。然后你要整理好 GitHub 仓库的内容。就是把 Read me 文件的写好。就是包括里面的各种各样的场景的展示，要让它非常的美观，易读，能够吸引玩家，让大家都来沉浸式的体验这个东西，可以，告诉别人怎么样去下载，并且，点开那个 html 文件之后，就只可以直接游玩。等等的这些东西都要说清楚，然后对于目前的这几款游戏做一个宣传视频吧，就是每一个游戏可能都有一些简单的场景，你做好配乐，做好各种各样的镜头感然后把这些东西都整合好。

*Translation: "Put the game this project has just made on the website together with the earlier games, and put their code and the prompts that made them into a GitHub repository, open source. Organise the repository and write the README well: show the different scenes, make it beautiful, easy to read and inviting so people come and play, and explain how to download it and that opening the HTML file is enough to play. Then make a promo video for these games: a few scenes from each, with music and good camera work, all cut together."*

## What came out of them

- [`index.html`](../index.html): the arcade home page with the dithered sunset, the four game cards and the Knee Down course list.
- A pause menu in every game: Esc or the MENU button; resume, sound, arcade home, and in Knee Down restart and change course.
- Deployment as a Cloudflare Workers static-assets site, which is free at this size.
- This repository, its README and the promo film in [`../film`](../film).
