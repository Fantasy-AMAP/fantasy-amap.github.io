# Fantasy AIGC Team

Research on generative worlds, embodied interaction, and digital humans at Alibaba AMAP CV Lab.

[Team website](<https://fantasy-amap.github.io/>)

## Join Us

We’re hiring research scientists, engineers, and interns in world models, video generation, Physical AI, and AI creativity. If you’d like to join us, just send your CV to Frank Jiang.

[frank.jf@alibaba-inc.com](<mailto:frank.jf@alibaba-inc.com?subject=Application%20-%20Fantasy%20AIGC%20Team>) · [Frank Jiang](<https://frankjiang.github.io/>)

## Research vision

We study what stays consistent as a scene changes, how an agent’s actions affect it, and what makes human motion believable.

- **World** · Generate explorable scenes that preserve geometry and state as time and viewpoint change. (ABot-World, FantasyWorld, LongForcing)
- **Interaction** · Study how actions change a scene and how an agent uses what it sees to decide where to move. (FantasyVLN, OneLA, FantasyHSI)
- **Human** · Animate faces and bodies from audio or motion controls while preserving identity. (FantasyTalking, FantasyTalking2, FantasyPortrait, FantasyID)

## Research milestones

- **Dec 2026** · [Four papers at ICLR 2027](<https://fantasy-amap.github.io/#research>)
  LongForcing, OneLA, GAD, and TriFold were accepted at ICLR 2027.
- **Dec 2026** · [ABot-World-0.5 report](<https://arxiv.org/abs/2612.05986>)
  Our December 4 report examines how scaling interaction data and model size affects physical consistency in generated worlds.
- **Nov 2026** · [Iris and Halo demos](<https://amap-cvlab.github.io/ABot-World/>)
  We released Iris-5B weights and six interactive demos on November 24. Halo-30B went live on Reactor the next day.
- **Nov 2026** · [Halo on WBench Navigation](<https://meituan-longcat.github.io/WBench/#leaderboard>)
  Halo-30B’s Nov 5 submission ranked first for Average (84.8) and Physical (74.2) on the 158-case Navigation split, evaluated with Qwen3.8-27B.
- **Aug 2026** · [ABot-World-0 runs for 24 hours](<https://amap-cvlab.github.io/abot-world-0-24h/>)
  On Aug 15, the team announced a recorded demo of ABot-World-0 generating one continuous world for 24 hours.
- **Jan 2026** · [FantasyVLN release](<https://fantasy-amap.github.io/fantasy-vln/>)
  The team released training and inference code and model weights. The paper appeared at CVPR 2026.
- **Jan 2026** · [FantasyWorld at ICLR 2026](<https://fantasy-amap.github.io/fantasy-world/>)
  FantasyWorld was accepted to ICLR 2026. Its 0.1 release also led the 3D WorldScore-Static ranking in the December 2025 snapshot.
- **Dec 2025** · [First on WorldScore-Static](<https://huggingface.co/spaces/Howieeeee/WorldScore_Leaderboard/blob/0a41776a8aec20c57a8cd3e0af78af4364ef45b5/leaderboard.csv>)
  FantasyWorld-0.1 led the 3D WorldScore-Static ranking with 78.55 in the Dec 28, 2025 snapshot.
- **Nov 2025** · [Two AAAI 2026 acceptances](<https://fantasy-amap.github.io/#research>)
  FantasyTalking2 and FantasyHSI were accepted to AAAI 2026.
- **Jul 2025** · [FantasyTalking accepted to ACM MM](<https://dl.acm.org/doi/10.1145/3746027.3755217>)
  FantasyTalking was accepted to ACM Multimedia 2025.
- **Apr 2025** · [Portrait model releases](<https://fantasy-amap.github.io/fantasy-talking/>)
  FantasyTalking and FantasyID released inference code and model weights.

## Fantasy AIGC Family

### ABot-World-0.5

**Tech Report · Dec 2026** · World

ABot-World-0.5 generates video in response to your actions. Iris-5B runs on a single GPU, while Halo-30B also generates synchronized audio.

[Project](<https://amap-cvlab.github.io/ABot-World/>) · [Report](<https://arxiv.org/abs/2612.05986>) · [Studio (Iris-5B)](<https://abot-world.amap.com/>) · [Reactor (Halo-30B)](<https://go.reactor.inc/abot-halo>) · [GitHub](<https://github.com/amap-cvlab/ABot-World>) · [Hugging Face (Iris)](<https://huggingface.co/acvlab/ABot-World-0-5-5B-Iris>) · [ModelScope (Iris)](<https://modelscope.cn/models/amap_cvlab/ABot-World-0-5-5B-Iris>)

[On Nov 5, 2026, Halo-30B ranked first for Average (84.8) and Physical (74.2) on WBench Navigation, evaluated with Qwen3.8-27B.](<https://meituan-longcat.github.io/WBench/#leaderboard>)

### ABot-World-0

**Tech Report · Jul 2026** · World

The technical report describes real-time, action-conditioned video generation. The 24-hour recording shows how the model handles extended exploration.

[Project](<https://amap-cvlab.github.io/ABot-World/abot-world-0.html>) · [24h Rollout](<https://amap-cvlab.github.io/abot-world-0-24h/>) · [Report](<https://arxiv.org/abs/2607.19191>) · [GitHub](<https://github.com/amap-cvlab/ABot-World>) · [Hugging Face](<https://huggingface.co/acvlab/ABot-World-0-5B-LF>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/ABot-World-0-5B-LF>) · [Dataset (Explorer-500h)](<https://huggingface.co/datasets/acvlab/ABot-World-Explorer-500h>)

### FantasyWorld

**ICLR 2026** · World

FantasyWorld predicts video and 3D geometry together in one forward pass. The shared prediction supports camera-controlled exploration with consistent scene structure.

[Project](<https://fantasy-amap.github.io/fantasy-world/>) · [ICLR Paper](<https://proceedings.iclr.cc/paper_files/paper/2026/hash/a9500ba57161026d7f3f17f9f88d9a90-Abstract-Conference.html>) · [arXiv](<https://arxiv.org/abs/2509.21657>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-world>) · [Hugging Face (Wan2.1)](<https://huggingface.co/acvlab/FantasyWorld-Wan2.1-I2V-14B-480P>) · [ModelScope (Wan2.1)](<https://modelscope.cn/amap_cvlab/FantasyWorld-Wan2.1-I2V-14B-480P>) · [Hugging Face (Wan2.2)](<https://huggingface.co/acvlab/FantasyWorld-Wan2.2-Fun-A14B-Control-Camera>) · [ModelScope (Wan2.2)](<https://modelscope.cn/amap_cvlab/FantasyWorld-Wan2.2-Fun-A14B-Control-Camera>)

[FantasyWorld-0.1 led the 3D WorldScore-Static ranking with 78.55 in the Dec 28, 2025 snapshot.](<https://huggingface.co/spaces/Howieeeee/WorldScore_Leaderboard/blob/0a41776a8aec20c57a8cd3e0af78af4364ef45b5/leaderboard.csv>)

### FantasyVLN

**CVPR 2026** · Interaction

FantasyVLN guides an agent through a scene using language instructions and first-person views. Training combines text reasoning with imagined views so the agent can predict its next action directly at runtime.

[Project](<https://fantasy-amap.github.io/fantasy-vln/>) · [CVF Paper](<https://openaccess.thecvf.com/content/CVPR2026/papers/Zuo_FantasyVLN_Unified_Multimodal_Chain-of-Thought_Reasoning_for_Vision-and-Language_Navigation_CVPR_2026_paper.pdf>) · [arXiv](<https://arxiv.org/abs/2601.13976>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-vln>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyVLN>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyVLN>)

### FantasyEvo

**Preprint · Nov 2026** · World

FantasyEvo helps video models depict physical events more accurately by changing how prompts describe them. It learns model-specific writing rules from errors in generated clips, then applies them once per prompt.

[Project](<https://fantasy-amap.github.io/FantasyEvo/>) · [arXiv](<https://arxiv.org/abs/2611.37090>) · [Project Repository](<https://github.com/Fantasy-AMAP/FantasyEvo>)

### LongForcing

**ICLR 2027** · World

LongForcing helps long videos keep objects recognizable and motion consistent as generation continues. A teacher model supervises longer student-generated sequences during training, including later frames where errors accumulate.

[Project](<https://fantasy-amap.github.io/LongForcing/>) · [arXiv](<https://arxiv.org/abs/2610.18289>)

### OneLA

**ICLR 2027** · Interaction

OneLA learns a shared latent action space from video without action labels. The learned actions condition a shared world model across games, navigation, driving, and robotics.

[Project](<https://fantasy-amap.github.io/OneLA/>) · [arXiv](<https://arxiv.org/abs/2610.20160>)

### GAD

**ICLR 2027** · World

Geometry Attention Distillation teaches video attention to preserve geometric correspondences as the camera or objects move. The geometric teacher is used during training.

[Project](<https://fantasy-amap.github.io/GAD/>) · [arXiv](<https://arxiv.org/abs/2610.18779>)

### TriFold

**ICLR 2027** · World

TriFold generates 3D scenes from a single image or a point cloud. It organizes a scene’s 3D Gaussians on three planes and learns how many are needed to reconstruct each region.

[Project](<https://fantasy-amap.github.io/TriFold/>) · [arXiv](<https://arxiv.org/abs/2610.23050>) · [Project Repository](<https://github.com/Fantasy-AMAP/TriFold>)

### FantasyHSI

**AAAI 2026** · Interaction

FantasyHSI uses a graph-based multi-agent framework to synthesize human motion and interaction over time in 3D scenes.

[Project](<https://fantasy-amap.github.io/fantasy-hsi/>) · [AAAI Paper](<https://ojs.aaai.org/index.php/AAAI/article/download/37758/41720>) · [arXiv](<https://arxiv.org/abs/2509.01232>) · [Project Repository](<https://github.com/Fantasy-AMAP/fantasy-hsi>)

### FantasyTalking2

**AAAI 2026** · Human

FantasyTalking2 animates a portrait from speech, matching the speaker’s lip movements to the audio. It uses preference feedback to train for lip sync, natural motion, and image quality together.

[Project](<https://fantasy-amap.github.io/fantasy-talking2/>) · [AAAI Paper](<https://ojs.aaai.org/index.php/AAAI/article/download/37962/41924>) · [arXiv](<https://arxiv.org/abs/2508.11255>) · [Project Repository](<https://github.com/Fantasy-AMAP/fantasy-talking2>)

### FantasyTalking

**ACM MM 2025** · Human

FantasyTalking turns a still portrait and a speech recording into a video of the subject talking and gesturing. It learns body motion from the whole clip, then aligns lip movements with the audio frame by frame.

[Project](<https://fantasy-amap.github.io/fantasy-talking/>) · [ACM Paper](<https://dl.acm.org/doi/10.1145/3746027.3755217>) · [arXiv](<https://arxiv.org/abs/2504.04842>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-talking>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyTalking>) · [Hugging Face Space](<https://huggingface.co/spaces/acvlab/FantasyTalking>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyTalking>)

### FantasyPortrait

**Preprint · Jul 2025** · Human

FantasyPortrait uses expression-augmented diffusion and masked cross-attention to animate one or more portraits from expression signals.

[Project](<https://fantasy-amap.github.io/fantasy-portrait/>) · [arXiv](<https://arxiv.org/abs/2507.12956>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-portrait>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyPortrait>) · [Multi-Expr Dataset](<https://huggingface.co/datasets/acvlab/FantasyPortrait-Multi-Expr>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyPortrait>)

### FantasyID

**Preprint · Feb 2025** · Human

FantasyID uses 3D facial priors to preserve a subject's identity in text-to-video generation without per-identity fine-tuning.

[Project](<https://fantasy-amap.github.io/fantasy-id/>) · [arXiv](<https://arxiv.org/abs/2502.13995>) · [GitHub](<https://github.com/Fantasy-AMAP/fantasy-id>) · [Hugging Face](<https://huggingface.co/acvlab/FantasyID>) · [ModelScope](<https://modelscope.cn/models/amap_cvlab/FantasyID>)
