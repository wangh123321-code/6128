## 1. 架构设计

```mermaid
graph TD
    subgraph "客户端（浏览器）"
        A["Vue 3 应用层"] --> B["UI组件层"]
        A --> C["状态管理层（Pinia）"]
        D["Babylon.js 3D引擎层"] --> E["场景/相机/光照"]
        D --> F["建筑/设备模型"]
        D --> G["交互系统（拾取/漫游）"]
        D --> H["LOD优化/后处理"]
        C --> D
        B --> C
        I["WebSocket客户端"] --> C
    end
    subgraph "模拟数据层"
        J["Mock WebSocket服务"] --> I
        K["传感器数据模拟器"] --> J
        L["设备状态生成器"] --> J
    end
    subgraph "静态资源层"
        M["程序化材质/纹理"]
        N["SVG图标资源"]
        O["字体资源"]
    end
    B --- M
    B --- N
    B --- O
```

## 2. 技术说明

- **前端框架**：Vue 3.4 + TypeScript 5.4 + Vite 5.2（组合式API + `<script setup>`）
- **状态管理**：Pinia 2.1（设备状态、警报列表、用户模式、漫游状态集中管理）
- **3D引擎**：Babylon.js 7.0（核心渲染、物理、后处理、LOD、输入系统）
- **UI样式**：TailwindCSS 3.4 + SCSS（玻璃拟态工具类自定义扩展）
- **图表组件**：Chart.js 4.4 + vue-chartjs（24小时趋势曲线、水质环形图）
- **路由**：Vue Router 4.3（登录页 → 主平台路由守卫）
- **Mock服务**：Vite Plugin Mock 5 + 自定义WebSocket模拟服务
- **构建优化**：Rollup代码分割、按需引入、Tree Shaking、Gzip压缩

## 3. 路由定义

| 路由路径 | 页面组件 | 用途 |
|----------|----------|------|
| `/login` | `views/LoginView.vue` | 用户登录页，账号密码验证后跳转 |
| `/platform` | `views/PlatformView.vue` | 3D运维主平台，包含场景+全部UI层 |
| `*` | 重定向`/login` | 未匹配路由默认跳转登录页 |

## 4. 核心数据结构（TypeScript类型定义）

```typescript
// 设备系统分类
enum DeviceSystem {
  WATER_CYCLE = 'water_cycle',    // 水循环系统（蓝）
  TEMPERATURE = 'temperature',    // 温控系统（红）
  DISINFECT = 'disinfect',        // 消毒系统（紫）
  LIGHTING = 'lighting'           // 照明系统（黄）
}

// 设备运行状态
enum DeviceStatus {
  NORMAL = 'normal',              // 正常
  WARNING = 'warning',            // 异常（闪烁红）
  OFFLINE = 'offline'             // 离线（灰色）
}

// 水泵设备详情
interface PumpDetail {
  id: string;
  name: string;
  system: DeviceSystem;
  status: DeviceStatus;
  position: { x: number; y: number; z: number };
  metrics: {
    flowRate: number;             // 流量 m³/h
    head: number;                 // 扬程 m
    motorTemp: number;            // 电机温度 °C
    runHours: number;             // 运行时长 h
  };
  history24h: { time: string; value: number }[];
  lastUpdate: number;             // 最后更新时间戳
}

// 泳池水质数据
interface WaterQuality {
  poolId: string;
  temperature: number;            // 水温 °C（标准25-28）
  ph: number;                     // PH值（标准6.8-8.2）
  chlorine: number;               // 余氯 mg/L（标准0.3-0.5）
  lastUpdate: number;
}

// 警报
interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  level: 'critical' | 'warning';
  message: string;
  timestamp: number;
  resolved: boolean;
}

// 用户模式
type ViewMode = 'birdseye' | 'firstperson';
```

## 5. 目录结构

```
src/
├── assets/              # 静态资源（字体/SVG）
├── components/
│   ├── platform/        # 主平台UI组件
│   │   ├── TopNav.vue           # 顶部导航栏
│   │   ├── DeviceTree.vue       # 左侧设备树
│   │   ├── DevicePanel.vue      # 设备详情浮窗
│   │   ├── AlertBanner.vue      # 警报横幅
│   │   ├── WaterQualityPanel.vue# 水质悬浮面板
│   │   └── RoamHUD.vue          # 漫游HUD
│   └── common/          # 通用组件（按钮/卡片/图表）
├── stores/              # Pinia状态
│   ├── deviceStore.ts   # 设备状态管理
│   ├── alertStore.ts    # 警报管理
│   └── sceneStore.ts    # 场景/模式管理
├── views/
│   ├── LoginView.vue    # 登录页
│   └── PlatformView.vue # 主平台页
├── babylon/             # 3D场景核心
│   ├── SceneManager.ts  # 场景总管理器
│   ├── builders/        # 场景构建器
│   │   ├── StadiumBuilder.ts  # 场馆建筑构建
│   │   ├── DeviceBuilder.ts   # 设备模型构建
│   │   └── PoolBuilder.ts     # 泳池+水面构建
│   ├── interactions/    # 交互系统
│   │   ├── PickerSystem.ts     # 设备点击拾取
│   │   ├── FirstPersonCtrl.ts  # 第一人称控制
│   │   └── CameraFly.ts        # 视角飞行插值
│   └── effects/         # 特效
│       ├── HighlightFx.ts      # 设备外框高亮
│       ├── WaterFx.ts          # 水波纹动画
│       └── LightingFx.ts       # 照明开关控制
├── services/
│   ├── wsClient.ts      # WebSocket客户端
│   └── mockServer.ts    # Mock数据模拟
├── types/               # TypeScript类型定义
├── router/              # 路由配置
└── App.vue
```

## 6. 关键技术实现说明

### 6.1 LOD分级优化
- 使用Babylon.js原生`LODLevel` API，每个设备构建3级模型：
  - LOD0（距离<15m）：高模，含管道接口、显示屏细节
  - LOD1（15m-40m）：中模，基础几何形状+材质
  - LOD2（>40m）：低模，最简Box代理+纯色贴图

### 6.2 WebSocket数据推送策略
- 连接建立后300ms内发送全量设备快照
- 传感器数据按系统分通道推送，水循环500ms/次，温控1s/次
- 心跳包15s间隔，连续3次未响应标记设备为离线（灰色）
- 断连后自动重连，指数退避1s/2s/4s/8s最大30s

### 6.3 视角飞行插值
- 采用三阶贝塞尔曲线生成相机路径，确保速度平滑
- 飞行时长根据距离动态计算（1-3秒）
- 使用`camera.attachControl(false)`临时禁用输入避免冲突

### 6.4 水面波纹与颜色变换
- 自定义`ShaderMaterial`实现Gerstner波叠加
- 颜色超标时使用`Color4.Lerp`在3秒内平滑过渡到橙色
- 波纹幅度随超标程度0.05→0.2线性增强

### 6.5 照明开关模拟
- 每个灯具绑定一个`PointLight`或`SpotLight`
- 点击时通过Tween在0.5秒内渐变强度0↔目标值
- 区域灯具使用光照层（Lightmap）烘焙间接照明

### 6.6 性能优化措施
- 5个机房区域使用`BoundingBox`视锥剔除（Frustum Culling）
- 材质启用`freezeWorldMatrix`对静态建筑
- 后处理管线按距离动态开启/关闭（>80m自动关闭Bloom）
- 渲染分辨率按设备性能动态调整（1080Ti以上1.0x，集成显卡0.7x）
- 每帧执行的拾取检测使用八叉树空间加速
