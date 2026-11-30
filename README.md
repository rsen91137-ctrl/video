# 人是神（Claude ver.）

仿照网友根据 DeepSeek 形象制作的《人是猫》短片，用 Claude 拟人形象重新做的同人 MV。
网友常把 Claude 调侃为"神"，所以主题是「人是神」：被称作神的 Claude 下凡调查人类，最后发现——人类才是神。

- 歌词：[`lyrics/人是神.md`](lyrics/人是神.md)（句数、字数、押韵位置与原曲一致）
- 动画工程：[`mv/`](mv/)（Remotion，1920×1080，30fps，2 分 14 秒，17 个场景对应原片分镜）
- 音频与素材生成流程：[`pipeline/`](pipeline/)

## 制作流程

1. **原曲分析**：用 htdemucs_ft 把原曲分离成人声和伴奏；用 Whisper 加画面字幕还原原歌词结构；提取人声音高曲线和每句的时间点。
2. **填词**：按原曲每句的字数和韵脚写《人是神》，副歌保留日语拟声结构（「人は猫」→「人は神」）。
3. **演唱**：MiniMax music-cover 按原旋律唱新歌词，再用 htdemucs 分离出人声。没唱对的后副歌和桥段单独截出来重唱一次，按小节重新对齐。
4. **音色**：用户提供的 Claude 语音（0:19 之后）去掉背景音乐后作参考，用零样本歌声转换（YingMusic SVC）把演唱转换成 Claude 音色。
5. **对齐与混音**：按音高曲线做 DTW，把新歌声逐段对齐到原曲伴奏的时间轴上（被唱慢的部分用 WORLD 声码器重新定时），再和原曲伴奏混音、响度标准化。
6. **画面**：以用户提供的 Claude 三视图为参考，用 nano-banana-pro 生成 12 个 Q 版立绘姿势，背景和道具用 nano-banana 生成，全部抠图后在 Remotion 里做成动画。大字排版、手账风、像素游戏、拍立得、白板等都对应原片分镜。

## 本地渲染

```bash
cd mv
npm install
./scripts/fetch-fonts.sh        # 下载 SIL OFL 开源字体
# 把混好的音轨放到 mv/public/audio/mix.wav（仓库不包含，见下）
npx remotion studio              # 预览
npx remotion render RenShiShen out/renshishen.mp4 --codec=h264 --crf=19
```

## 仓库里没有的文件

这个仓库是公开的，下面这些不提交：
- **音轨与成片**：伴奏来自原曲（版权属于原作者）。
- **用户提供的语音样本和形象三视图**。
- **字体文件**：用 `fetch-fonts.sh` 下载。

## 致谢

- 原曲：张卡斯《人是猫》
- 改编参考：星落落_oi（DeepSeek 版翻唱 MV）
- 形象参考：网友绘制的 Claude 拟人三视图
- 字体：Dela Gothic One、ZCOOL 庆科黄油体、ZCOOL 快乐体、Noto Sans SC、Oswald（均为 SIL Open Font License）
- 动画框架：[Remotion](https://www.remotion.dev)（个人使用免费授权）
