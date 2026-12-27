# 程序化角色建模候选目录

本页记录 11 个待讨论的项目。仅核对公开源码、许可文件与作者展示，未安装或移植这些项目。示例只链接到作者发布的位置。功能判断来自所链接的版本，运行条件来自源码和文档，未在本工程内逐项实测。

| 要解决的问题 | 候选 | 讨论前先看 |
| --- | --- | --- |
| 正侧面之间的脸型、眼形和遮挡 | anime-character-creator、AniForge、视角相关变形研究 | 远眼何时收窄或被遮挡，眼线是否随眼球一起移动 |
| 少量导线形成有体积的发束 | HairDeck、Hamr、HairMesh、HairHarpy | 头顶发缝、发梢扭转、背面、低头碰肩 |
| 发丝、衣摆和表情的运行时行为 | three-vrm、HairDeck | 动画与弹簧的更新次序，重置和碰撞 |
| 裁片、贴身衣物与蒙皮 | GarmentCode、Hamr、libigl | 不同体型的肩腋与裙摆，弯肘后权重是否连续 |
| 道具和封闭硬表面 | Manifold | 布尔结果能否保留法线、UV、材质和权重 |

## 脸部与描线

### [anime-character-creator](https://github.com/rhedak/anime-character-creator) · [`8a52cd14`](https://github.com/rhedak/anime-character-creator/commit/8a52cd146445b1aee4d890df5e44bcf9102cceef)

- [`body-adult-eyes.ts`](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/ts/src/body-adult-eyes.ts) 的 `adultEyeOutlines` 输出眼部轮廓。[`core-head.ts`](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/ts/src/core-head.ts) 有 `headEdgeX`、`eyePlacement`、`headPaths` 和 `makeHairstyle`。另见 [眼睛测量](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/harness/franzi/eyes_measure.py)、[眼睑测量](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/harness/franzi/lid_measure.py)和[作者画风对照](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/docs/img/risa-polish.png)。
- TS 生成二维 SVG，测量脚本用 Python。几何计算无需 Blender 或 CUDA。适合讨论怎样从控制点描述眼睑和脸缘。二维路径本身没有头部深度、远眼自遮挡或连续转头信息。
- 代码 [MIT](https://github.com/rhedak/anime-character-creator/blob/8a52cd146445b1aee4d890df5e44bcf9102cceef/LICENSE)。作者说明部分造型从 AI 参考图开始。参考图、人物数值、描线和样图不随函数一并收录。

### [AniForge](https://github.com/beijixingdeyan/AniForge) · [`54b9567e`](https://github.com/beijixingdeyan/AniForge/commit/54b9567ebd703dd4061919ca09693d08a383abd5)

- [`head.py`](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/aniforge/gen/head.py) 的 `_head_profile`、`_head_surface_point`、`_surface_frame` 可定位头表面，`_eye_card` 和 `_lid_bm` 负责眼片和眼睑。[`hair.py`](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/aniforge/gen/hair.py) 包含 `_shell_bm`、`_bangs_bms`、`_side_locks`、`tail_points`。[`rig.py`](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/aniforge/gen/rig.py) 提供 `weight_proximity`。
- 看[作者整身图](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/dist/sample_render.png)与[少女示例](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/dist/showcase_shoujo.png)。示例可见穿插和变形，造型较粗，只作为技术候选。眼片绕到斜侧面的贴合、背面和关节弯曲均需另验，不能作为美术验收基线。
- Blender 4.2+ 插件，建模依赖 Blender 数据结构和 BMesh，未要求 CUDA。代码 [MIT](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/LICENSE)。作者将可选 KayKit、Quaternius 基底标为 CC0，见[基底来源](https://github.com/beijixingdeyan/AniForge/blob/54b9567ebd703dd4061919ca09693d08a383abd5/tools/install_basemeshes.py)。具体包仍须按原始来源核对。

## 发束、动态与服装

### [HairDeck](https://github.com/skyookys/hairdeck) · [`07a7370c`](https://github.com/skyookys/hairdeck/commit/07a7370c7205b2b3ba4ebb08de795b54730b9dd7)

- [作者项目页和动态展示](https://hyzcluster.github.io/HairDeck) · [在线演示](https://huggingface.co/spaces/hyz317/HairDeck) · [模型说明](https://huggingface.co/hyz317/HairDeck)。作者示例的发束层次、不同发型与动态表现值得比较。展示效果涉及输入卡片及模型，不能由单个函数保证。
- **已有导线或发片**　[`frames.py`](https://github.com/skyookys/hairdeck/blob/07a7370c7205b2b3ba4ebb08de795b54730b9dd7/hairdeck/cards/frames.py) 的 `bishop` 沿曲线传播局部方向。[`mesh.py`](https://github.com/skyookys/hairdeck/blob/07a7370c7205b2b3ba4ebb08de795b54730b9dd7/hairdeck/cards/mesh.py) 的 `bishop_mesh`、`card_uv`、`cards_to_mesh` 生成网格和 UV。[`sim.py`](https://github.com/skyookys/hairdeck/blob/07a7370c7205b2b3ba4ebb08de795b54730b9dd7/hairdeck/spring/sim.py) 的 `bind`、`skin_blend`、`deform` 处理绑定与变形。这些 NumPy、trimesh 路径可在 CPU 上计算，无需 Blender。须先有合理导线、宽度、根部方向和绑定。
- **从输入推理发型**　作者的完整流程要求 Linux x86-64、Python 3.12 和 NVIDIA CUDA GPU。代码和自有检查点按[作者声明](https://github.com/skyookys/hairdeck/blob/07a7370c7205b2b3ba4ebb08de795b54730b9dd7/README.md)采用 [Apache-2.0](https://github.com/skyookys/hairdeck/blob/07a7370c7205b2b3ba4ebb08de795b54730b9dd7/LICENSE)。CHARM、Dora-VAE、DINOv3 等第三方数据、模型和代码各有条款。

### [Hamr](https://github.com/hrabanazviking/Hamr) · [`11493a46`](https://github.com/hrabanazviking/Hamr/commit/11493a4616e23155220a3aa51a0aff128902d4b1)

- [发束 mesh.py](https://github.com/hrabanazviking/Hamr/blob/11493a4616e23155220a3aa51a0aff128902d4b1/src/hamr/hair/mesh.py) 的 `generate_guide_curves`、`interpolate_curve_points`、`apply_wave_to_curve`，[`weights.py`](https://github.com/hrabanazviking/Hamr/blob/11493a4616e23155220a3aa51a0aff128902d4b1/src/hamr/rigs/weights.py) 的 `smooth_weight_map`，[服装 mesh.py](https://github.com/hrabanazviking/Hamr/blob/11493a4616e23155220a3aa51a0aff128902d4b1/src/hamr/clothing/mesh.py) 的 `compute_clothing_regions`、`_duplicate_region`、`_offset_along_normals`。见[作者展示](https://github.com/hrabanazviking/Hamr/blob/11493a4616e23155220a3aa51a0aff128902d4b1/f5796b46-87be-49ef-927d-7e7ac3320153.jpg)。
- 部分导线计算是纯 Python，可用 CPU。创建曲线对象、网格和服装的完整流程依赖 Blender。区域复制加法线偏移可以产生贴身外壳，无法保证腋下无穿插，也不能自动生成宽松剪裁。
- 核对分支为 Development。根目录 [LICENSE](https://github.com/hrabanazviking/Hamr/blob/11493a4616e23155220a3aa51a0aff128902d4b1/LICENSE) 载明 MIT，尾部另有作者说明。MB-Lab 等底模、纹理及衍生资源要按各自来源另审。

### [three-vrm](https://github.com/pixiv/three-vrm) · [`d381848d`](https://github.com/pixiv/three-vrm/commit/d381848d37a6342b9e4b0c1dc94a91e0d0b95648)

- [`VRMSpringBoneJoint.ts`](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts) 的 `VRMSpringBoneJoint.update`，[`VRMExpressionManager.ts`](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/packages/three-vrm-core/src/expressions/VRMExpressionManager.ts) 的 `VRMExpressionManager` 与 [`MToonMaterial.ts`](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/packages/three-vrm-materials-mtoon/src/MToonMaterial.ts) 的 `MToonMaterial`。看[碰撞示例](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/packages/three-vrm-springbone/examples/collider.html)与[材质示例](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/packages/three-vrm-materials-mtoon/examples/index.html)。
- TS / Three.js。弹簧与表情计算可走 CPU，材质展示用 WebGL 或相应 WebGPU 管线，无需 Blender 或 CUDA。它接收现成骨骼、碰撞体和表情绑定。需检查与现有求解器是否重复驱动同一关节。
- 代码 [MIT](https://github.com/pixiv/three-vrm/blob/d381848d37a6342b9e4b0c1dc94a91e0d0b95648/LICENSE)。每个 VRM 的作者授权、元数据和贴图条款独立。

### [GarmentCode](https://github.com/maria-korosteleva/GarmentCode) · [`3b3c23cf`](https://github.com/maria-korosteleva/GarmentCode/commit/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb)

- 纸样层的 [Edge](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/pygarment/garmentcode/edge.py)、[Panel](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/pygarment/garmentcode/panel.py)、[Component](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/pygarment/garmentcode/component.py) 及 [`sleeves.py`](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/assets/garment_programs/sleeves.py) 的 `SleevePanel`，可讨论从人体尺寸、袖长和松量到缝合边。[作者交互配置器](https://garmentcode.ethz.ch/) · [论文与样例](https://igl.ethz.ch/projects/garmentcode/)。
- Python 纸样几何可在 CPU 上计算，无需 Blender。三维披挂、碰撞和批量数据生成另有 Warp 等流程，硬件条件见[生成说明](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/docs/Running_data_generation.md)。纸样不能直接替代已蒙皮的游戏服装。
- 代码 [MIT](https://github.com/maria-korosteleva/GarmentCode/blob/3b3c23cff7fb541238da3bfa3dbe8263ab8a97eb/LICENSE)。人体网格、测量数据和 [GarmentCodeData](https://igl.ethz.ch/projects/GarmentCodeData/) 的许可单独核对。

### [Manifold](https://github.com/elalish/manifold) · [`0899e52c`](https://github.com/elalish/manifold/commit/0899e52c624fbccb0e35c04770ca5f874349f07b)

- [`manifold.h`](https://github.com/elalish/manifold/blob/0899e52c624fbccb0e35c04770ca5f874349f07b/include/manifold/manifold.h) 的 `Manifold::Boolean` 与 `BatchBoolean` 适用于护甲、配饰或道具的封闭实体。见[手镯示例](https://github.com/elalish/manifold/blob/0899e52c624fbccb0e35c04770ca5f874349f07b/samples/src/bracelet.cpp)和 [ManifoldCAD](https://manifoldcad.org/)。
- C++ / WASM，CPU 路径无需 Blender 或 CUDA。输入有开放边、自交或薄片时须先检查拓扑。布尔重建之后的蒙皮和材质边界另验。
- 代码 [Apache-2.0](https://github.com/elalish/manifold/blob/0899e52c624fbccb0e35c04770ca5f874349f07b/LICENSE)。外部输入模型、样例所引数据及可选依赖按来源核对。

## 附带限制或仅供研究

### [libigl](https://github.com/libigl/libigl) · [`6ef11ac6`](https://github.com/libigl/libigl/commit/6ef11ac680bb75910698443206ef8de21899f03d)

- [`bbw.h`](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/include/igl/bbw.h) 的 `bbw` 求有界双调和权重。[`arap.h`](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/include/igl/arap.h) 的 `arap_precomputation` 与 `arap_solve` 用于尽量保持局部形状的变形。见[权重教程](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/tutorial/403_BoundedBiharmonicWeights/main.cpp)与[形变教程](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/tutorial/405_AsRigidAsPossible/main.cpp)。
- C++ / Eigen CPU 求解，无需 Blender 或 CUDA。约束点、域网格、边界和计算成本都影响结果。权重求解本身无法判断动漫眼部的美术目标。
- 上述文件头为 [MPL-2.0](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/LICENSE.MPL2)，涉及文件级义务。仓库另有 [GPL](https://github.com/libigl/libigl/blob/6ef11ac680bb75910698443206ef8de21899f03d/LICENSE.GPL) 组件。按具体文件、求解器、示例网格和依赖逐项检查，不能按仓库标签一概判断。

### [HairMesh](https://github.com/riel-gab/hairmesh) · [`f7187ded`](https://github.com/riel-gab/hairmesh/commit/f7187ded5911e88e58cceef23958bd1a70fa4d74)

- [`sections.py`](https://github.com/riel-gab/hairmesh/blob/f7187ded5911e88e58cceef23958bd1a70fa4d74/hairmesh/core/sections.py) 的 `resampleParallel`，[`surfaces.py`](https://github.com/riel-gab/hairmesh/blob/f7187ded5911e88e58cceef23958bd1a70fa4d74/hairmesh/core/surfaces.py) 的 `surfaceData`、`mergeWeld`。见[作者曲线到网格演示](https://github.com/riel-gab/hairmesh/blob/f7187ded5911e88e58cceef23958bd1a70fa4d74/docs/img/overview.gif)。Blender 工具，无专用 CUDA 要求。用途限于比较截面重采样、边界缝合和编辑体验。
- 代码 [GPL-3.0-or-later](https://github.com/riel-gab/hairmesh/blob/f7187ded5911e88e58cceef23958bd1a70fa4d74/LICENSE)。不把实现复制进 MIT 库。文档及媒体原则上保留权利，图标和 Wolfcut 示例等例外见[独立资产条款](https://github.com/riel-gab/hairmesh/blob/f7187ded5911e88e58cceef23958bd1a70fa4d74/ASSETS-LICENSE.md)。

### [HairHarpy](https://github.com/Rackta/HairHarpy) · [`382b82ef`](https://github.com/Rackta/HairHarpy/commit/382b82ef98d5c369ee2d13576eff336b02b0d370)

- [作者发布页](https://github.com/Rackta/HairHarpy/releases) · [图文操作手册](https://github.com/Rackta/HairHarpy/blob/382b82ef98d5c369ee2d13576eff336b02b0d370/docs/manual/README.md)。独立 Windows / Linux 图形程序，使用曲线与 NURBS 曲面。无需 Blender，未核实最低 GPU 规格。[`MeshCurves.h`](https://github.com/Rackta/HairHarpy/blob/382b82ef98d5c369ee2d13576eff336b02b0d370/src/scene/MeshCurves.h) 的 `edgeChains`、`polylinesToCurves` 仅供定位作者所述操作。
- **禁止移植。** [自定义许可](https://github.com/Rackta/HairHarpy/blob/382b82ef98d5c369ee2d13576eff336b02b0d370/LICENSE.md)允许用户使用自身作品，未经书面许可禁止分发程序或其部分、作为服务提供、并入其他产品。内置角色、名称和美术另受限制。只链接作者页面。

### [View-Dependent Deformation Fields](https://github.com/Martin-elmqirmi/view_dependent_deformation_fields) · [`c2addc06`](https://github.com/Martin-elmqirmi/view_dependent_deformation_fields/commit/c2addc06c84ae486751ca9ed5c51f93374342c61)

- [作者项目页、论文与演示](https://martin-elmqirmi.github.io/view_dependent_deformation_fields_project_page/)。[`mesh_view_deformer.py`](https://github.com/Martin-elmqirmi/view_dependent_deformation_fields/blob/c2addc06c84ae486751ca9ed5c51f93374342c61/deformation/mesh_view_deformer.py) 的 `MeshViewDeformer` 和 [`mesh_view_deformation.py`](https://github.com/Martin-elmqirmi/view_dependent_deformation_fields/blob/c2addc06c84ae486751ca9ed5c51f93374342c61/deformation/mesh_view_deformation.py) 的 `MeshViewDeformation.deform` 标明研究范围。可讨论用若干斜角约束中间视角的变形，仍需检验正侧面、双向转头和动画连续性。
- 作者实现用 PyTorch / CUDA，网格路径与高斯路径不同，无 Blender 前置要求。核对版本未找到明确代码许可或示例资产授权。**仅研究论文方法，不复制实现、数据或演示素材。**

## 后续维护

每次复核先记录上游提交与文件路径，再分开核对代码、权重、数据、示例和依赖许可。作者展示、源码阅读和本库实测分别记录。若决定试用，另建实验记录，写明最少输入、输出、运行环境、失败样例和复现方式。候选目录只保留链接和结论。
