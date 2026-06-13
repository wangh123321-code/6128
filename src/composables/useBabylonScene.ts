import { ref, shallowRef, onBeforeUnmount } from 'vue';
import {
  Engine,
  Scene,
  ArcRotateCamera,
  UniversalCamera,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  Color3,
  Color4,
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  ActionManager,
  ExecuteCodeAction,
  Animation,
  CubicEase,
  EasingFunction,
  Mesh,
  PointLight,
  SpotLight,
  Matrix,
  Quaternion,
  Ray,
  DefaultRenderingPipeline,
  SSAORenderingPipeline,
  DepthOfFieldEffectBlurLevel
} from '@babylonjs/core';
import { DeviceSystem, DeviceStatus } from '../types';
import type { Device, DevicePosition } from '../types';
import { useDeviceStore } from '../stores/deviceStore';
import { useSceneStore } from '../stores/sceneStore';
import { useAlertStore } from '../stores/alertStore';

interface SceneMeshes {
  building: Mesh | null;
  rooms: Mesh[];
  devices: Map<string, { mesh: Mesh; outline: Mesh; lodLevels: LodLevel[] }>;
  pool: Mesh | null;
  water: Mesh | null;
  lights: Map<string, { mesh: Mesh; light: PointLight | SpotLight }>;
  waterQualityPanel: Mesh | null;
}

interface LodLevel {
  distance: number;
  mesh: Mesh;
}

interface SystemColors {
  water: Color3;
  temp: Color3;
  disinfect: Color3;
  lighting: Color3;
  warning: Color3;
  offline: Color3;
}

const SYSTEM_COLORS: SystemColors = {
  water: new Color3(0.2, 0.7, 1.0),
  temp: new Color3(1.0, 0.3, 0.3),
  disinfect: new Color3(0.7, 0.3, 1.0),
  lighting: new Color3(1.0, 0.8, 0.2),
  warning: new Color3(1.0, 0.1, 0.1),
  offline: new Color3(0.4, 0.4, 0.4)
};

export function useBabylonScene() {
  const canvasRef = ref<HTMLCanvasElement | null>(null);
  const engine = shallowRef<Engine | null>(null);
  const scene = shallowRef<Scene | null>(null);
  const birdseyeCamera = shallowRef<ArcRotateCamera | null>(null);
  const fpCamera = shallowRef<UniversalCamera | null>(null);
  const meshes = shallowRef<SceneMeshes>({
    building: null,
    rooms: [],
    devices: new Map(),
    pool: null,
    water: null,
    lights: new Map(),
    waterQualityPanel: null
  });

  const deviceStore = useDeviceStore();
  const sceneStore = useSceneStore();
  const alertStore = useAlertStore();

  let animationFrameId: number | null = null;
  let lastTime = 0;
  let frameCount = 0;
  let fpsUpdateTime = 0;
  let warningAnimations: Map<string, { mat: PBRMaterial; baseColor: Color3 }> = new Map();
  let waterWaveTime = 0;
  const keys: Record<string, boolean> = {};
  let playerVelocity = new Vector3(0, 0, 0);
  const PLAYER_SPEED = 0.15;
  const PLAYER_HEIGHT = 1.7;

  const initScene = (canvas: HTMLCanvasElement) => {
    canvasRef.value = canvas;
    engine.value = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    scene.value = new Scene(engine.value);
    scene.value.clearColor = new Color4(0.03, 0.08, 0.15, 1.0);

    createCameras();
    createLights();
    createPostProcessing();
    createBuilding();
    createRooms();
    createPool();
    createDevices();
    createLightingFixtures();
    createWaterQualityPanel();
    setupInput();
    startRenderLoop();

    window.addEventListener('resize', handleResize);
  };

  const createCameras = () => {
    if (!scene.value) return;

    birdseyeCamera.value = new ArcRotateCamera(
      'birdseye',
      -Math.PI / 2.5,
      Math.PI / 3.5,
      120,
      new Vector3(40, 0, 20),
      scene.value
    );
    birdseyeCamera.value.attachControl(canvasRef.value!, true);
    birdseyeCamera.value.lowerRadiusLimit = 5;
    birdseyeCamera.value.upperRadiusLimit = 200;
    birdseyeCamera.value.wheelDeltaPercentage = 0.02;
    birdseyeCamera.value.minZ = 0.1;
    birdseyeCamera.value.maxZ = 1000;

    fpCamera.value = new UniversalCamera(
      'fp',
      new Vector3(0, PLAYER_HEIGHT, 80),
      scene.value
    );
    fpCamera.value.fov = Math.PI / 2.5;
    fpCamera.value.minZ = 0.1;
    fpCamera.value.maxZ = 500;
    fpCamera.value.angularSensibility = 800;
    fpCamera.value.inertia = 0.9;

    scene.value.activeCamera = birdseyeCamera.value;
  };

  const createLights = () => {
    if (!scene.value) return;

    const hemiLight = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene.value);
    hemiLight.intensity = 0.6;
    hemiLight.diffuse = new Color3(0.8, 0.85, 0.95);
    hemiLight.groundColor = new Color3(0.2, 0.25, 0.3);

    const sunLight = new DirectionalLight('sun', new Vector3(-0.5, -1, -0.3), scene.value);
    sunLight.intensity = 0.8;
    sunLight.diffuse = new Color3(1.0, 0.98, 0.9);
  };

  const createPostProcessing = () => {
    if (!scene.value || !engine.value) return;

    const pipeline = new DefaultRenderingPipeline('pipeline', true, scene.value, [
      scene.value.activeCamera!
    ]);
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.8;
    pipeline.bloomWeight = 0.2;
    pipeline.bloomKernel = 32;
    pipeline.bloomScale = 0.5;
    pipeline.fxaaEnabled = true;
    pipeline.samples = 2;
  };

  const createBuilding = () => {
    if (!scene.value) return;

    const buildingMat = new PBRMaterial('buildingMat', scene.value);
    buildingMat.albedoColor = new Color3(0.85, 0.88, 0.92);
    buildingMat.metallic = 0.1;
    buildingMat.roughness = 0.7;

    const building = MeshBuilder.CreateBox('building', {
      width: 120,
      height: 25,
      depth: 80
    }, scene.value);
    building.position = new Vector3(40, 12.5, 20);
    building.material = buildingMat;
    meshes.value.building = building;

    const roofMat = new PBRMaterial('roofMat', scene.value);
    roofMat.albedoColor = new Color3(0.3, 0.35, 0.4);
    roofMat.metallic = 0.3;
    roofMat.roughness = 0.5;

    const roof = MeshBuilder.CreateBox('roof', {
      width: 125,
      height: 2,
      depth: 85
    }, scene.value);
    roof.position = new Vector3(40, 26, 20);
    roof.material = roofMat;

    const windowMat = new PBRMaterial('windowMat', scene.value);
    windowMat.albedoColor = new Color3(0.2, 0.5, 0.8);
    windowMat.metallic = 0.9;
    windowMat.roughness = 0.1;
    windowMat.alpha = 0.6;

    for (let floor = 0; floor < 3; floor++) {
      for (let i = 0; i < 8; i++) {
        const windowFront = MeshBuilder.CreateBox(`winFront${floor}-${i}`, {
          width: 8,
          height: 4,
          depth: 0.3
        }, scene.value);
        windowFront.position = new Vector3(-15 + i * 15, 4 + floor * 7, 60.2);
        windowFront.material = windowMat;
        windowFront.parent = building;

        const windowBack = MeshBuilder.CreateBox(`winBack${floor}-${i}`, {
          width: 8,
          height: 4,
          depth: 0.3
        }, scene.value);
        windowBack.position = new Vector3(-15 + i * 15, 4 + floor * 7, -20.2);
        windowBack.material = windowMat;
        windowBack.parent = building;
      }

      for (let i = 0; i < 5; i++) {
        const windowLeft = MeshBuilder.CreateBox(`winLeft${floor}-${i}`, {
          width: 0.3,
          height: 4,
          depth: 8
        }, scene.value);
        windowLeft.position = new Vector3(-20.2, 4 + floor * 7, -10 + i * 15);
        windowLeft.material = windowMat;
        windowLeft.parent = building;

        const windowRight = MeshBuilder.CreateBox(`winRight${floor}-${i}`, {
          width: 0.3,
          height: 4,
          depth: 8
        }, scene.value);
        windowRight.position = new Vector3(100.2, 4 + floor * 7, -10 + i * 15);
        windowRight.material = windowMat;
        windowRight.parent = building;
      }
    }
  };

  const createRooms = () => {
    if (!scene.value) return;

    const roomMat = new PBRMaterial('roomMat', scene.value);
    roomMat.albedoColor = new Color3(0.5, 0.55, 0.6);
    roomMat.metallic = 0.2;
    roomMat.roughness = 0.6;
    roomMat.alpha = 0.15;
    roomMat.backFaceCulling = false;

    const roomPositions = [
      { x: 0, z: 0 }, { x: 40, z: 0 }, { x: 80, z: 0 },
      { x: 20, z: 40 }, { x: 60, z: 40 }
    ];

    roomPositions.forEach((pos, idx) => {
      const room = MeshBuilder.CreateBox(`room${idx + 1}`, {
        width: 35,
        height: 6,
        depth: 35
      }, scene.value);
      room.position = new Vector3(pos.x, 3, pos.z);
      room.material = roomMat;
      meshes.value.rooms.push(room);

      const floorMat = new PBRMaterial('floorMat', scene.value);
      floorMat.albedoColor = new Color3(0.25, 0.28, 0.32);
      floorMat.metallic = 0.1;
      floorMat.roughness = 0.8;

      const floor = MeshBuilder.CreateBox(`floor${idx + 1}`, {
        width: 34,
        height: 0.2,
        depth: 34
      }, scene.value);
      floor.position = new Vector3(pos.x, 0.1, pos.z);
      floor.material = floorMat;

      const wallMat = new PBRMaterial('wallMat', scene.value);
      wallMat.albedoColor = new Color3(0.7, 0.72, 0.75);
      wallMat.metallic = 0.05;
      wallMat.roughness = 0.9;

      const wallHeight = 5.8;
      const wallThickness = 0.3;
      const wallDepth = 34.5;
      const wallWidth = 34.5;

      const wallN = MeshBuilder.CreateBox(`wall${idx}N`, { width: wallWidth, height: wallHeight, depth: wallThickness }, scene.value);
      wallN.position = new Vector3(pos.x, 3, pos.z - 17.4);
      wallN.material = wallMat;

      const wallS = MeshBuilder.CreateBox(`wall${idx}S`, { width: wallWidth, height: wallHeight, depth: wallThickness }, scene.value);
      wallS.position = new Vector3(pos.x, 3, pos.z + 17.4);
      wallS.material = wallMat;

      const wallW = MeshBuilder.CreateBox(`wall${idx}W`, { width: wallThickness, height: wallHeight, depth: wallDepth }, scene.value);
      wallW.position = new Vector3(pos.x - 17.4, 3, pos.z);
      wallW.material = wallMat;

      const wallE = MeshBuilder.CreateBox(`wall${idx}E`, { width: wallThickness, height: wallHeight, depth: wallDepth }, scene.value);
      wallE.position = new Vector3(pos.x + 17.4, 3, pos.z);
      wallE.material = wallMat;
    });
  };

  const createPool = () => {
    if (!scene.value) return;

    const poolMat = new PBRMaterial('poolMat', scene.value);
    poolMat.albedoColor = new Color3(0.2, 0.3, 0.4);
    poolMat.metallic = 0.2;
    poolMat.roughness = 0.5;

    const pool = MeshBuilder.CreateBox('pool', {
      width: 50,
      height: 3,
      depth: 25
    }, scene.value);
    pool.position = new Vector3(40, -0.5, -15);
    pool.material = poolMat;
    meshes.value.pool = pool;

    const laneMat = new PBRMaterial('laneMat', scene.value);
    laneMat.albedoColor = new Color3(0.9, 0.95, 1.0);
    laneMat.metallic = 0.1;
    laneMat.roughness = 0.6;

    for (let i = 0; i < 9; i++) {
      const lane = MeshBuilder.CreateBox(`lane${i}`, {
        width: 48,
        height: 0.05,
        depth: 0.2
      }, scene.value);
      lane.position = new Vector3(40, 0.03, -25 + i * 2.8);
      lane.material = laneMat;
    }

    const waterMat = new PBRMaterial('waterMat', scene.value);
    waterMat.albedoColor = new Color3(0.1, 0.5, 0.8);
    waterMat.metallic = 0.3;
    waterMat.roughness = 0.1;
    waterMat.alpha = 0.7;
    waterMat.backFaceCulling = false;

    const water = MeshBuilder.CreateBox('water', {
      width: 49,
      height: 0.15,
      depth: 24
    }, scene.value);
    water.position = new Vector3(40, 0.5, -15);
    water.material = waterMat;
    meshes.value.water = water;
  };

  const createDevices = () => {
    if (!scene.value) return;

    deviceStore.devices.forEach(device => {
      createDeviceMesh(device);
    });
  };

  const createDeviceMesh = (device: Device) => {
    if (!scene.value) return;

    const pos = device.position;
    const isLighting = device.system === DeviceSystem.LIGHTING;

    const deviceMesh = createDeviceMeshByType(device.system, pos, device.id);
    deviceMesh.position = new Vector3(pos.x, pos.y, pos.z);
    deviceMesh.metadata = { deviceId: device.id, type: 'device' };

    const outlineColor = getSystemColor(device.system);
    const outline = createOutline(deviceMesh, outlineColor);
    outline.metadata = { deviceId: device.id, type: 'outline' };

    const lodLevels = createLODLevels(deviceMesh, device.system, pos);

    setupDeviceInteraction(deviceMesh, device.id);
    setupDeviceInteraction(outline, device.id);

    meshes.value.devices.set(device.id, { mesh: deviceMesh, outline, lodLevels });
    updateDeviceVisualState(device);
  };

  const createDeviceMeshByType = (system: DeviceSystem, pos: DevicePosition, id: string): Mesh => {
    if (!scene.value) return new Mesh('empty', null);

    const mat = new PBRMaterial(`devMat${id}`, scene.value);
    mat.albedoColor = getSystemColor(system);
    mat.metallic = 0.6;
    mat.roughness = 0.3;

    let mesh: Mesh;

    switch (system) {
      case DeviceSystem.WATER_CYCLE:
        mesh = MeshBuilder.CreateCylinder(`pump${id}`, {
          height: 2.5,
          diameterTop: 0.8,
          diameterBottom: 1.2,
          tessellation: 16
        }, scene.value);

        const motor = MeshBuilder.CreateBox(`motor${id}`, {
          width: 1.5,
          height: 1.2,
          depth: 1.5
        }, scene.value);
        motor.position.y = 1.2;
        motor.parent = mesh;
        motor.material = mat;

        const pipe1 = MeshBuilder.CreateCylinder(`pipe1${id}`, {
          height: 2,
          diameter: 0.3,
          tessellation: 8
        }, scene.value);
        pipe1.rotation.z = Math.PI / 2;
        pipe1.position = new Vector3(0.8, 0.8, 0);
        pipe1.parent = mesh;
        pipe1.material = mat;

        const pipe2 = MeshBuilder.CreateCylinder(`pipe2${id}`, {
          height: 1.5,
          diameter: 0.25,
          tessellation: 8
        }, scene.value);
        pipe2.position = new Vector3(0, 2, 0);
        pipe2.parent = mesh;
        pipe2.material = mat;
        break;

      case DeviceSystem.TEMPERATURE:
        mesh = MeshBuilder.CreateBox(`hvac${id}`, {
          width: 2.5,
          height: 3,
          depth: 2
        }, scene.value);

        const vent = MeshBuilder.CreateBox(`vent${id}`, {
          width: 2,
          height: 0.1,
          depth: 1.5
        }, scene.value);
        vent.position.y = 1.55;
        vent.parent = mesh;
        vent.material = mat;

        const display = MeshBuilder.CreatePlane(`display${id}`, {
          width: 0.8,
          height: 0.5
        }, scene.value);
        display.position = new Vector3(0, 0.5, 1.01);
        display.parent = mesh;

        const displayMat = new PBRMaterial(`displayMat${id}`, scene.value);
        displayMat.albedoColor = new Color3(0.1, 0.1, 0.1);
        displayMat.emissiveColor = new Color3(0.1, 0.8, 0.2);
        display.material = displayMat;
        break;

      case DeviceSystem.DISINFECT:
        mesh = MeshBuilder.CreateCylinder(`disinfect${id}`, {
          height: 3,
          diameter: 1,
          tessellation: 16
        }, scene.value);

        const tankTop = MeshBuilder.CreateSphere(`tankTop${id}`, {
          diameter: 1,
          segments: 16,
          slice: 0.5
        }, scene.value);
        tankTop.rotation.x = Math.PI;
        tankTop.position.y = 1.5;
        tankTop.parent = mesh;
        tankTop.material = mat;

        const tubes = MeshBuilder.CreateCylinder(`tubes${id}`, {
          height: 1.5,
          diameter: 0.15,
          tessellation: 8
        }, scene.value);
        tubes.position = new Vector3(0.5, -0.5, 0);
        tubes.parent = mesh;
        tubes.material = mat;
        break;

      case DeviceSystem.LIGHTING:
      default:
        mesh = MeshBuilder.CreateBox(`light${id}`, {
          width: 2,
          height: 0.3,
          depth: 1
        }, scene.value);
        mesh.position.y += 2;

        const panel = MeshBuilder.CreatePlane(`panel${id}`, {
          width: 1.8,
          height: 0.8
        }, scene.value);
        panel.position.y = -0.16;
        panel.rotation.x = Math.PI / 2;
        panel.parent = mesh;

        const lightMat = new PBRMaterial(`lightMat${id}`, scene.value);
        lightMat.albedoColor = new Color3(1.0, 0.95, 0.8);
        lightMat.emissiveColor = new Color3(0.8, 0.7, 0.3);
        panel.material = lightMat;
        break;
    }

    mesh.material = mat;
    return mesh;
  };

  const createLODLevels = (mesh: Mesh, system: DeviceSystem, pos: DevicePosition): LodLevel[] => {
    if (!scene.value) return [];

    const lodLevels: LodLevel[] = [];

    const lowMat = new StandardMaterial(`lowMat${mesh.name}`, scene.value);
    lowMat.disableLighting = true;
    lowMat.emissiveColor = getSystemColor(system);

    const lowPoly = MeshBuilder.CreateBox(`low${mesh.name}`, {
      width: 1.5,
      height: 2,
      depth: 1.5
    }, scene.value);
    lowPoly.position = new Vector3(pos.x, pos.y, pos.z);
    lowPoly.material = lowMat;
    lowPoly.setEnabled(false);
    lowPoly.metadata = { deviceId: mesh.metadata?.deviceId, type: 'device', lod: 'low' };

    lodLevels.push({
      distance: 80,
      mesh: lowPoly
    });

    const veryLowMat = new StandardMaterial(`vlowMat${mesh.name}`, scene.value);
    veryLowMat.disableLighting = true;
    veryLowMat.emissiveColor = getSystemColor(system).scale(0.5);

    const veryLow = MeshBuilder.CreateSphere(`vlow${mesh.name}`, {
      diameter: 1,
      segments: 8
    }, scene.value);
    veryLow.position = new Vector3(pos.x, pos.y, pos.z);
    veryLow.material = veryLowMat;
    veryLow.setEnabled(false);
    veryLow.metadata = { deviceId: mesh.metadata?.deviceId, type: 'device', lod: 'vlow' };

    lodLevels.push({
      distance: 150,
      mesh: veryLow
    });

    mesh.addLODLevel(lodLevels[0].distance, lodLevels[0].mesh);
    mesh.addLODLevel(lodLevels[1].distance, lodLevels[1].mesh);

    return lodLevels;
  };

  const createOutline = (mesh: Mesh, color: Color3): Mesh => {
    if (!scene.value) return new Mesh('emptyOutline', null);

    const outline = mesh.clone(`${mesh.name}Outline`, null, true)!;
    const outlineMat = new ShaderMaterialOutline(`outlineMat${mesh.name}`, scene.value, color);
    outline.material = outlineMat.material;
    outline.scaling.scaleInPlace(1.08);
    outline.renderingGroupId = 0;
    outline.actionManager = null;
    outline.isPickable = true;

    return outline;
  };

  const setupDeviceInteraction = (mesh: Mesh, deviceId: string) => {
    if (!scene.value) return;

    mesh.actionManager = new ActionManager(scene.value);

    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPickTrigger, () => {
        handleDeviceClick(deviceId);
      })
    );

    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPointerOverTrigger, () => {
        document.body.style.cursor = 'pointer';
        const deviceData = meshes.value.devices.get(deviceId);
        if (deviceData) {
          deviceData.outline.scaling.scaleInPlace(1.15);
        }
      })
    );

    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPointerOutTrigger, () => {
        document.body.style.cursor = 'default';
        const deviceData = meshes.value.devices.get(deviceId);
        if (deviceData) {
          deviceData.outline.scaling.scaleInPlace(1 / 1.15);
        }
      })
    );
  };

  const handleDeviceClick = (deviceId: string) => {
    const device = deviceStore.devices.find(d => d.id === deviceId);
    if (!device) return;

    if (device.system === DeviceSystem.LIGHTING) {
      toggleLight(deviceId);
    }

    deviceStore.setSelectedDevice(deviceId);
    flyToDevice(deviceId);
  };

  const toggleLight = (deviceId: string) => {
    const device = deviceStore.devices.find(d => d.id === deviceId);
    if (!device || device.system !== DeviceSystem.LIGHTING) return;

    device.isLightOn = !device.isLightOn;
    const lightData = meshes.value.lights.get(deviceId);
    if (lightData) {
      lightData.light.setEnabled(device.isLightOn);
      const mat = lightData.mesh.material as PBRMaterial;
      if (mat.emissiveColor) {
        mat.emissiveColor = device.isLightOn
          ? new Color3(0.8, 0.7, 0.3)
          : new Color3(0.1, 0.1, 0.1);
      }
    }

    const deviceData = meshes.value.devices.get(deviceId);
    if (deviceData) {
      const children = deviceData.mesh.getChildMeshes();
      children.forEach(child => {
        if (child.name.startsWith('panel')) {
          const panelMat = child.material as PBRMaterial;
          panelMat.emissiveColor = device.isLightOn
            ? new Color3(0.8, 0.7, 0.3)
            : new Color3(0.1, 0.1, 0.1);
        }
      });
    }
  };

  const createLightingFixtures = () => {
    if (!scene.value) return;

    deviceStore.devices
      .filter(d => d.system === DeviceSystem.LIGHTING)
      .forEach(device => {
        const lightData = meshes.value.devices.get(device.id);
        if (!lightData) return;

        const spotLight = new SpotLight(
          `spot${device.id}`,
          new Vector3(device.position.x, device.position.y + 2, device.position.z),
          new Vector3(0, -1, 0),
          Math.PI / 4,
          2,
          scene.value!
        );
        spotLight.intensity = 15;
        spotLight.diffuse = new Color3(1.0, 0.95, 0.85);
        spotLight.range = 15;
        spotLight.setEnabled(device.isLightOn ?? true);

        meshes.value.lights.set(device.id, {
          mesh: lightData.mesh,
          light: spotLight
        });
      });

    const poolLightPositions = [
      { x: 25, z: -25 }, { x: 55, z: -25 },
      { x: 25, z: -5 }, { x: 55, z: -5 }
    ];

    poolLightPositions.forEach((pos, idx) => {
      const poolLight = new PointLight(
        `poolLight${idx}`,
        new Vector3(pos.x, 3, pos.z),
        scene.value!
      );
      poolLight.intensity = 8;
      poolLight.diffuse = new Color3(0.6, 0.8, 1.0);
      poolLight.range = 20;
    });
  };

  const createWaterQualityPanel = () => {
    if (!scene.value) return;

    const panel = MeshBuilder.CreatePlane('waterQualityPanel', {
      width: 8,
      height: 3
    }, scene.value);
    panel.position = new Vector3(40, 5, -3);
    panel.billboardMode = Mesh.BILLBOARDMODE_Y;
    panel.isPickable = false;

    const panelMat = new StandardMaterial('wqPanelMat', scene.value);
    panelMat.opacityTexture = null;
    panelMat.diffuseColor = new Color3(0.05, 0.1, 0.2);
    panelMat.alpha = 0.85;
    panelMat.backFaceCulling = false;
    panel.material = panelMat;

    meshes.value.waterQualityPanel = panel;
  };

  const setupInput = () => {
    if (!canvasRef.value) return;

    canvasRef.value.addEventListener('wheel', handleWheel, { passive: false });

    window.addEventListener('keydown', (e) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape' && sceneStore.mode === 'firstperson') {
        document.exitPointerLock();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    document.addEventListener('pointerlockchange', () => {
      sceneStore.setPointerLock(document.pointerLockElement === canvasRef.value);
      if (fpCamera.value && sceneStore.mode === 'firstperson') {
        fpCamera.value.attachControl(canvasRef.value, true);
      }
    });
  };

  const handleWheel = (e: WheelEvent) => {
    if (sceneStore.mode !== 'birdseye' || !birdseyeCamera.value) return;

    const delta = e.deltaY > 0 ? 1 : -1;
    const currentRadius = birdseyeCamera.value.radius;
    const target = birdseyeCamera.value.target;

    if (currentRadius < 15 && delta < 0) {
      const pickedPoint = getPickedPointAtTarget(target);
      if (pickedPoint) {
        const nearbyDevice = findNearbyDevice(pickedPoint);
        if (nearbyDevice) {
          deviceStore.setSelectedDevice(nearbyDevice.id);
        }
      }
    }
  };

  const getPickedPointAtTarget = (target: Vector3): Vector3 | null => {
    if (!scene.value || !birdseyeCamera.value) return null;

    const ray = Ray.CreateNewFromTo(
      birdseyeCamera.value.position,
      target
    );
    const pick = scene.value.pickWithRay(ray);
    return pick?.pickedPoint || null;
  };

  const findNearbyDevice = (point: Vector3): Device | null => {
    let nearest: Device | null = null;
    let minDist = 5;

    deviceStore.devices.forEach(device => {
      const devPos = new Vector3(device.position.x, device.position.y, device.position.z);
      const dist = Vector3.Distance(point, devPos);
      if (dist < minDist) {
        minDist = dist;
        nearest = device;
      }
    });

    return nearest;
  };

  const startRenderLoop = () => {
    if (!engine.value || !scene.value) return;

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);

      const deltaTime = time - lastTime;
      lastTime = time;
      frameCount++;

      if (time - fpsUpdateTime > 1000) {
        sceneStore.setFps(Math.round(frameCount * 1000 / (time - fpsUpdateTime)));
        fpsUpdateTime = time;
        frameCount = 0;
      }

      updateWarningAnimations();
      updateWaterQualityVisual();
      updateWaterWaves(deltaTime);

      if (sceneStore.mode === 'firstperson') {
        updateFirstPersonMovement(deltaTime);
      }

      scene.value.render();
    };

    animationFrameId = requestAnimationFrame(render);
  };

  const updateWarningAnimations = () => {
    const time = Date.now();

    warningAnimations.forEach((anim, deviceId) => {
      const pulse = (Math.sin(time * 0.01) + 1) / 2;
      const warningColor = SYSTEM_COLORS.warning;
      const blended = Color3.Lerp(anim.baseColor, warningColor, 0.5 + pulse * 0.5);
      anim.mat.emissiveColor = blended;

      const deviceData = meshes.value.devices.get(deviceId);
      if (deviceData) {
        const outlineMat = deviceData.outline.material as StandardMaterial;
        if (outlineMat.emissiveColor) {
          outlineMat.emissiveColor = blended;
        }
      }
    });
  };

  const updateWaterQualityVisual = () => {
    if (!meshes.value.water) return;

    const wq = deviceStore.waterQuality;
    const tempBad = wq.temperature < 24 || wq.temperature > 29;
    const phBad = wq.ph < 6.8 || wq.ph > 8.0;
    const clBad = wq.chlorine < 0.2 || wq.chlorine > 0.6;

    const waterMat = meshes.value.water.material as PBRMaterial;

    if (tempBad || phBad || clBad) {
      waterMat.albedoColor = new Color3(0.9, 0.5, 0.1);
      waterMat.emissiveColor = new Color3(0.3, 0.15, 0.05);
    } else {
      waterMat.albedoColor = new Color3(0.1, 0.5, 0.8);
      waterMat.emissiveColor = new Color3(0, 0, 0);
    }
  };

  const updateWaterWaves = (deltaTime: number) => {
    if (!meshes.value.water) return;

    waterWaveTime += deltaTime * 0.002;
    const wave = Math.sin(waterWaveTime) * 0.03 + Math.sin(waterWaveTime * 1.7) * 0.02;
    meshes.value.water.position.y = 0.5 + wave;
  };

  const updateFirstPersonMovement = (deltaTime: number) => {
    if (!fpCamera.value || !canvasRef.value) return;

    const camera = fpCamera.value;
    const speed = PLAYER_SPEED * (deltaTime / 16);

    const forward = new Vector3(
      -Math.sin(camera.rotation.y),
      0,
      -Math.cos(camera.rotation.y)
    );
    const right = new Vector3(
      Math.cos(camera.rotation.y),
      0,
      -Math.sin(camera.rotation.y)
    );

    playerVelocity.scaleInPlace(0.85);

    if (keys['w']) playerVelocity.addInPlace(forward.scale(speed));
    if (keys['s']) playerVelocity.addInPlace(forward.scale(-speed));
    if (keys['a']) playerVelocity.addInPlace(right.scale(-speed));
    if (keys['d']) playerVelocity.addInPlace(right.scale(speed));
    if (keys[' ']) playerVelocity.y += speed * 0.5;
    if (keys['shift']) playerVelocity.y -= speed * 0.5;

    const newPos = camera.position.add(playerVelocity);
    newPos.y = PLAYER_HEIGHT + (keys[' '] ? 1 : 0) - (keys['shift'] ? 1 : 0);

    newPos.x = Math.max(-50, Math.min(130, newPos.x));
    newPos.z = Math.max(-50, Math.min(90, newPos.z));

    camera.position = newPos;

    const pickedPoint = new Vector3(camera.position.x, camera.position.y - 0.5, camera.position.z);
    const nearbyDevice = findNearbyDevice(pickedPoint);
    if (nearbyDevice && keys['e']) {
      handleDeviceClick(nearbyDevice.id);
    }
  };

  const getSystemColor = (system: DeviceSystem): Color3 => {
    switch (system) {
      case DeviceSystem.WATER_CYCLE: return SYSTEM_COLORS.water;
      case DeviceSystem.TEMPERATURE: return SYSTEM_COLORS.temp;
      case DeviceSystem.DISINFECT: return SYSTEM_COLORS.disinfect;
      case DeviceSystem.LIGHTING: return SYSTEM_COLORS.lighting;
      default: return new Color3(0.5, 0.5, 0.5);
    }
  };

  const updateDeviceVisualState = (device: Device) => {
    const deviceData = meshes.value.devices.get(device.id);
    if (!deviceData) return;

    const { mesh, outline } = deviceData;
    const baseColor = getSystemColor(device.system);

    if (device.status === DeviceStatus.OFFLINE) {
      const mat = mesh.material as PBRMaterial;
      mat.albedoColor = SYSTEM_COLORS.offline;
      mat.emissiveColor = new Color3(0, 0, 0);
      mat.alpha = 0.6;

      const outlineMat = outline.material as StandardMaterial;
      outlineMat.emissiveColor = SYSTEM_COLORS.offline;

      warningAnimations.delete(device.id);
    } else if (device.status === DeviceStatus.WARNING) {
      const mat = mesh.material as PBRMaterial;
      mat.alpha = 1;

      if (!warningAnimations.has(device.id)) {
        warningAnimations.set(device.id, {
          mat: mesh.material as PBRMaterial,
          baseColor
        });
      }
    } else {
      const mat = mesh.material as PBRMaterial;
      mat.albedoColor = baseColor;
      mat.emissiveColor = new Color3(0, 0, 0);
      mat.alpha = 1;

      const outlineMat = outline.material as StandardMaterial;
      outlineMat.emissiveColor = baseColor;

      warningAnimations.delete(device.id);
    }
  };

  const flyToDevice = (deviceId: string) => {
    const device = deviceStore.devices.find(d => d.id === deviceId);
    if (!device) return;

    const targetPos = new Vector3(device.position.x, device.position.y, device.position.z);

    if (sceneStore.mode === 'birdseye' && birdseyeCamera.value) {
      const camera = birdseyeCamera.value;
      const startTarget = camera.target.clone();
      const startRadius = camera.radius;

      const endTarget = targetPos.clone();
      const endRadius = 8;

      const ease = new CubicEase();
      ease.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);

      const animTarget = Animation.CreateAndStartAnimation(
        'animTarget', camera, 'target', 30, 60,
        startTarget, endTarget, Animation.ANIMATIONLOOPMODE_CONSTANT, ease
      );

      const animRadius = Animation.CreateAndStartAnimation(
        'animRadius', camera, 'radius', 30, 60,
        startRadius, endRadius, Animation.ANIMATIONLOOPMODE_CONSTANT, ease
      );
    } else if (sceneStore.mode === 'firstperson' && fpCamera.value) {
      const camera = fpCamera.value;
      const startPos = camera.position.clone();
      const endPos = targetPos.add(new Vector3(0, PLAYER_HEIGHT, 5));

      const ease = new CubicEase();
      ease.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);

      Animation.CreateAndStartAnimation(
        'animFP', camera, 'position', 30, 90,
        startPos, endPos, Animation.ANIMATIONLOOPMODE_CONSTANT, ease
      );

      const dir = targetPos.subtract(camera.position);
      camera.rotation.y = Math.atan2(dir.x, dir.z);
    }
  };

  const switchCameraMode = (mode: 'birdseye' | 'firstperson') => {
    if (!scene.value || !birdseyeCamera.value || !fpCamera.value) return;

    if (mode === 'firstperson') {
      scene.value.activeCamera = fpCamera.value;
      birdseyeCamera.value.detachControl();
      fpCamera.value.attachControl(canvasRef.value!, true);

      setTimeout(() => {
        canvasRef.value?.requestPointerLock();
      }, 100);
    } else {
      scene.value.activeCamera = birdseyeCamera.value;
      fpCamera.value.detachControl();
      birdseyeCamera.value.attachControl(canvasRef.value!, true);
      document.exitPointerLock();
    }
  };

  const handleResize = () => {
    engine.value?.resize();
  };

  const cleanup = () => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }

    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', () => {});
    window.removeEventListener('keyup', () => {});

    if (canvasRef.value) {
      canvasRef.value.removeEventListener('wheel', handleWheel);
    }

    warningAnimations.clear();

    if (scene.value) {
      scene.value.dispose();
    }

    if (engine.value) {
      engine.value.dispose();
    }
  };

  onBeforeUnmount(cleanup);

  return {
    canvasRef,
    initScene,
    flyToDevice,
    switchCameraMode,
    updateDeviceVisualState,
    toggleLight,
    meshes
  };
}

class ShaderMaterialOutline {
  material: StandardMaterial;

  constructor(name: string, scene: Scene, color: Color3) {
    this.material = new StandardMaterial(name, scene);
    this.material.disableLighting = true;
    this.material.emissiveColor = color;
    this.material.alpha = 0.9;
    this.material.backFaceCulling = false;
    this.material.specularColor = new Color3(0, 0, 0);
  }
}
