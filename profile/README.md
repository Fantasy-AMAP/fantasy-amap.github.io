# Fantasy AIGC Team

Research on generative worlds, embodied interaction, and digital humans at Alibaba AMAP CV Lab.

[Team website](<https://fantasy-amap.github.io/>)

## Join Us

We’re looking for research scientists, engineers, and interns working on world models, video generation, Physical AI, or AI creativity. If you’d like to join us, just email Frank Jiang your CV.

[frank.jf@alibaba-inc.com](<mailto:frank.jf@alibaba-inc.com?subject=Application%20-%20Fantasy%20AIGC%20Team>) · [Frank Jiang](<https://frankjiang.github.io/>)

## Research vision

We study what stays consistent as a scene changes, how an agent’s actions affect it, and what makes human motion believable.

- **World** · Generate explorable scenes that preserve geometry and state as time and viewpoint change. (ABot-World, FantasyWorld, LongForcing)
- **Interaction** · Study how actions change a scene and how an agent uses what it sees to decide where to move. (FantasyVLN, OneLA, FantasyHSI)
- **Human** · Animate faces and bodies from audio or motion controls while preserving identity. (FantasyTalking, FantasyTalking2, FantasyPortrait, FantasyID)

## Research milestones

- **Dec 2026** · [ABot-World-0.5 report](<https://arxiv.org/abs/2612.05986>)
  The team announced the report on Dec 4. It examines how scaling interaction data and model capacity affects physical consistency in Iris-5B and Halo-30B.
- **Nov 2026** · [Iris and Halo](<https://amap-cvlab.github.io/ABot-World/>)
  Iris and Iris-BiT weights were released on Nov 24. The Halo Reactor demo followed on Nov 25.
- **Nov 2026** · [Halo on WBench Navigation](<https://meituan-longcat.github.io/WBench/#leaderboard>)
  Halo-30B entered WBench Navigation on Nov 5, ranking first for Average (84.8) and Physical (74.2) on the 158-case Navi split with Qwen3.8-27B.
- **Aug 2026** · [A 24-hour rollout](<https://amap-cvlab.github.io/abot-world-0-24h/>)
  ABot-World-0’s 24-hour continuous rollout became available to watch on Aug 15.
- **Jan 2026** · [FantasyVLN release](<https://fantasy-amap.github.io/fantasy-vln/>)
  The team released training and inference code and model weights. The paper appeared at CVPR 2026.
- **Jan 2026** · [FantasyWorld at ICLR](<https://fantasy-amap.github.io/fantasy-world/>)
  FantasyWorld was accepted to ICLR 2026.
- **Dec 2025** · [First on WorldScore-Static](<https://huggingface.co/spaces/Howieeeee/WorldScore_Leaderboard/blob/0a41776a8aec20c57a8cd3e0af78af4364ef45b5/leaderboard.csv>)
  FantasyWorld-0.1 led the 3D WorldScore-Static ranking with 78.55 in the Dec 28, 2025 snapshot.
- **Nov 2025** · [Two AAAI 2026 acceptances](<https://ojs.aaai.org/index.php/AAAI/article/download/37962/41924>)
  FantasyTalking2 and FantasyHSI were accepted to AAAI 2026.
- **Jul 2025** · [FantasyTalking accepted to ACM MM](<https://dl.acm.org/doi/10.1145/3746027.3755217>)
  FantasyTalking was accepted to ACM Multimedia 2025.
- **Apr 2025** · [Portrait model releases](<https://fantasy-amap.github.io/fantasy-talking/>)
  FantasyTalking and FantasyID released inference code and model weights.

## Fantasy AIGC Family

### ABot-World-0.5

**Report** · World

[On Nov 5, 2026, Halo-30B entered WBench Navigation in first place for Average (84.8) and Physical (74.2) with Qwen3.8-27B.](<https://meituan-longcat.github.io/WBench/#leaderboard>)

ABot-World-0.5 studies whether the physical effects of an action persist and shape subsequent actions. Iris-5B generates action-conditioned video, and Halo-30B generates synchronized audio and video.

[Project](<https://amap-cvlab.github.io/ABot-World/>) · [Report](<https://arxiv.org/abs/2612.05986>) · [Studio](<https://abot-world.amap.com/>) · [Reactor](<https://go.reactor.inc/abot-halo>) · [GitHub](<https://github.com/amap-cvlab/ABot-World>) · [Hugging Face (Iris)](<https://huggingface.co/acvlab/ABot-World-0-5-5B-Iris>) · [ModelScope (Iris)](<https://modelscope.cn/models/amap_cvlab/ABot-World-0-5-5B-Iris>)

### ABot-World-0

**Report** · World

ABot-World-0 generates action-conditioned video in real time on a single desktop GPU. Its public 24-hour rollout illustrates continuous exploration.

[Project](<https://amap-cvlab.github.io/ABot-World/abot-world-0.html>) · [24h Rollout](<https://amap-cvlab.github.io/abot-world-0-24h/>) · [Report](<https://arxiv.org/abs/2607.19191>) · [GitHub](<https://github.com/amap-cvlab/ABot-World>) · [Hugging Face](<https://huggingface.co/acvlab/ABot-World-0-5B-LF>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/ABot-World-0-5B-LF>) · [Explorer-500h](<https://huggingface.co/datasets/acvlab/ABot-World-Explorer-500h>)

### FantasyWorld

**ICLR 2026** · World

[FantasyWorld-0.1 led the 3D WorldScore-Static ranking with 78.55 in the Dec 28, 2025 snapshot.](<https://huggingface.co/spaces/Howieeeee/WorldScore_Leaderboard/blob/0a41776a8aec20c57a8cd3e0af78af4364ef45b5/leaderboard.csv>)

FantasyWorld predicts video and 3D geometry together in one forward pass. The shared prediction supports camera-controlled exploration with consistent scene structure.

[Project](<https://fantasy-amap.github.io/fantasy-world/>) · [ICLR Paper](<https://proceedings.iclr.cc/paper_files/paper/2026/hash/a9500ba57161026d7f3f17f9f88d9a90-Abstract-Conference.html>) · [arXiv](<https://arxiv.org/abs/2509.21657>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-world>) · [Hugging Face (Wan2.1)](<https://huggingface.co/acvlab/FantasyWorld-Wan2.1-I2V-14B-480P>) · [ModelScope (Wan2.1)](<https://modelscope.cn/amap_cvlab/FantasyWorld-Wan2.1-I2V-14B-480P>) · [Hugging Face (Wan2.2)](<https://huggingface.co/acvlab/FantasyWorld-Wan2.2-Fun-A14B-Control-Camera>) · [ModelScope (Wan2.2)](<https://modelscope.cn/amap_cvlab/FantasyWorld-Wan2.2-Fun-A14B-Control-Camera>)

### FantasyVLN

**CVPR 2026** · Interaction

FantasyVLN trains with multimodal chain-of-thought reasoning. At inference, it maps language instructions and visual observations directly to navigation actions.

[Project](<https://fantasy-amap.github.io/fantasy-vln/>) · [CVF Paper](<https://openaccess.thecvf.com/content/CVPR2026/papers/Zuo_FantasyVLN_Unified_Multimodal_Chain-of-Thought_Reasoning_for_Vision-and-Language_Navigation_CVPR_2026_paper.pdf>) · [arXiv](<https://arxiv.org/abs/2601.13976>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-vln>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyVLN>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyVLN>)

### FantasyEvo

**2026 Preprint** · World

FantasyEvo uses feedback from generated videos to refine model-specific prompting rules offline. At inference, it rewrites the prompt once and makes one video model call.

[Project](<https://fantasy-amap.github.io/FantasyEvo/>) · [arXiv](<https://arxiv.org/abs/2611.37090>) · [Project Repository](<https://github.com/Fantasy-AMAP/FantasyEvo>)

### LongForcing

**2026 Preprint** · World

LongForcing extends the history available to the teacher during training to reduce drift in long autoregressive video rollouts.

[Project](<https://fantasy-amap.github.io/LongForcing/>) · [arXiv](<https://arxiv.org/abs/2610.18289>)

### OneLA

**2026 Preprint** · Interaction

OneLA learns a shared latent action space from video without action labels. The learned actions condition a shared world model across games, navigation, driving, and robotics.

[Project](<https://fantasy-amap.github.io/OneLA/>) · [arXiv](<https://arxiv.org/abs/2610.20160>)

### GAD

**2026 Preprint** · World

Geometry Attention Distillation teaches video attention to preserve geometric correspondences as the camera or objects move. The geometric teacher is used during training.

[Project](<https://fantasy-amap.github.io/GAD/>) · [arXiv](<https://arxiv.org/abs/2610.18779>)

### TriFold

**2026 Preprint** · World

TriFold encodes irregular 3D Gaussian scenes into structured triplane latents. Its decoder adapts the spatial density of Gaussians to the scene.

[Project](<https://fantasy-amap.github.io/TriFold/>) · [arXiv](<https://arxiv.org/abs/2610.23050>) · [Project Repository](<https://github.com/Fantasy-AMAP/TriFold>)

### FantasyHSI

**AAAI 2026** · Interaction

FantasyHSI uses a graph-based multi-agent framework to synthesize human motion and interaction over time in 3D scenes.

[Project](<https://fantasy-amap.github.io/fantasy-hsi/>) · [AAAI Paper](<https://ojs.aaai.org/index.php/AAAI/article/download/37758/41720>) · [arXiv](<https://arxiv.org/abs/2509.01232>) · [Project Repository](<https://github.com/Fantasy-AMAP/fantasy-hsi>)

### FantasyTalking2

**AAAI 2026** · Human

FantasyTalking2 uses Talking-Critic and timestep-layer adaptive preference optimization to improve lip sync, motion naturalness, and visual quality in audio-driven portraits.

[Project](<https://fantasy-amap.github.io/fantasy-talking2/>) · [AAAI Paper](<https://ojs.aaai.org/index.php/AAAI/article/download/37962/41924>) · [arXiv](<https://arxiv.org/abs/2508.11255>) · [Project Repository](<https://github.com/Fantasy-AMAP/fantasy-talking2>)

### FantasyTalking

**ACM MM 2025** · Human

FantasyTalking is a Wan-based audio-driven portrait model that coordinates lip motion, facial expressions, and body gestures.

[Project](<https://fantasy-amap.github.io/fantasy-talking/>) · [ACM Paper](<https://dl.acm.org/doi/10.1145/3746027.3755217>) · [arXiv](<https://arxiv.org/abs/2504.04842>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-talking>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyTalking>) · [Hugging Face Space](<https://huggingface.co/spaces/acvlab/FantasyTalking>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyTalking>)

### FantasyPortrait

**arXiv 2025** · Human

FantasyPortrait uses expression-augmented diffusion and masked cross-attention to animate one or more portraits from expression signals.

[Project](<https://fantasy-amap.github.io/fantasy-portrait/>) · [arXiv](<https://arxiv.org/abs/2507.12956>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-portrait>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyPortrait>) · [Multi-Expr Dataset](<https://huggingface.co/datasets/acvlab/FantasyPortrait-Multi-Expr>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyPortrait>)

### FantasyID

**arXiv 2025** · Human

FantasyID uses 3D facial priors to preserve a subject's identity in text-to-video generation without per-identity fine-tuning.

[Project](<https://fantasy-amap.github.io/fantasy-id/>) · [arXiv](<https://arxiv.org/abs/2502.13995>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-id>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyID>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyID>)
