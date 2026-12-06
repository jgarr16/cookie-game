import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type {
  ClimbableBox,
  InteractiveProp,
  PropKind,
  ScratchTarget,
  SecretSpotDef,
} from './types';

interface LoadedTextures {
  woodFloor: THREE.Texture;
  kitchenTile: THREE.Texture;
  plasterWall: THREE.Texture;
  cozyRug: THREE.Texture;
  fabricSofa: THREE.Texture;
}

export class HouseWorld {
  public group = new THREE.Group();
  public props: InteractiveProp[] = [];
  public scratchTargets: ScratchTarget[] = [];
  public secretSpots: SecretSpotDef[] = [];
  public climbableBoxes: ClimbableBox[] = [];
  public losMeshes: THREE.Object3D[] = [];
  public cameraObstacles: THREE.Object3D[] = [];

  private textures!: LoadedTextures;
  private modelTemplates = new Map<string, THREE.Object3D>();
  private sunbeamMeshes: THREE.Mesh[] = [];

  constructor(private scene: THREE.Scene, private world: RAPIER.World) {
    this.group.name = 'HouseWorld';
    scene.add(this.group);
  }

  public initTextures(): void {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url: string, repeatX = 1, repeatY = 1): THREE.Texture => {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
      t.anisotropy = 4;
      return t;
    };

    const cozyRug = loadTex('assets/textures/cozy_rug.png', 1, 1);
    cozyRug.wrapS = THREE.ClampToEdgeWrapping;
    cozyRug.wrapT = THREE.ClampToEdgeWrapping;

    this.textures = {
      woodFloor: loadTex('assets/textures/wood_floor.png', 5, 6),
      kitchenTile: loadTex('assets/textures/kitchen_tile.png', 4, 4),
      plasterWall: loadTex('assets/textures/plaster_wall.png', 4, 2),
      cozyRug,
      fabricSofa: loadTex('assets/textures/fabric_sofa.png', 3, 3),
    };
  }

  public async loadModels(): Promise<void> {
    const gltfLoader = new GLTFLoader();
    const modelNames = [
      'sofa',
      'vase',
      'treat_jar',
      'plant_pot',
      'mug',
      'cookie_jar',
      'teapot',
      'cookie_plate',
      'cat_figurine',
    ] as const;
    await Promise.all(
      modelNames.map(async (name) => {
        const gltf = await gltfLoader.loadAsync(`assets/models/${name}.glb`);
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(box.min.y)) {
          root.position.y -= box.min.y;
        }
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.modelTemplates.set(name, root);
      })
    );
  }

  public buildStatic(): void {
    this.buildArchitecture();
    this.buildLivingRoom();
    this.buildKitchenAndDining();
    this.buildHallwayAndStudy();
    this.buildSecretSpots();
  }

  public attachSofaAndSpawnProps(): void {
    const sofaTpl = this.modelTemplates.get('sofa');
    if (sofaTpl) {
      const sofa = sofaTpl.clone();
      sofa.position.set(-6.0, 0, 5.2);
      sofa.rotation.y = Math.PI;
      this.group.add(sofa);
      const st = this.scratchTargets.find((s) => s.id === 'scratch_sofa');
      if (st) st.mesh = sofa;
    }
    this.spawnProps();
  }

  private addStaticBox(
    name: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    opts?: {
      climbable?: boolean;
      restricted?: boolean;
      hideClearanceY?: number;
      losBlock?: boolean;
      camBlock?: boolean;
      castShadow?: boolean;
    }
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = opts?.castShadow ?? true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const rb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, cy, cz));
    const col = RAPIER.ColliderDesc.cuboid(sx * 0.5, sy * 0.5, sz * 0.5).setCollisionGroups(0x0001ffff);
    this.world.createCollider(col, rb);

    if (opts?.climbable) {
      this.climbableBoxes.push({
        minX: cx - sx * 0.5,
        maxX: cx + sx * 0.5,
        minY: cy - sy * 0.5,
        maxY: cy + sy * 0.5,
        minZ: cz - sz * 0.5,
        maxZ: cz + sz * 0.5,
        restricted: opts.restricted,
        hideClearanceY: opts.hideClearanceY,
      });
    }
    if (opts?.losBlock) this.losMeshes.push(mesh);
    if (opts?.camBlock) this.cameraObstacles.push(mesh);
    return mesh;
  }

  private addVisualBox(
    name: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.name = name;
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private buildArchitecture(): void {
    const woodMat = new THREE.MeshStandardMaterial({ map: this.textures.woodFloor, roughness: 0.72 });
    const tileMat = new THREE.MeshStandardMaterial({ map: this.textures.kitchenTile, roughness: 0.58 });
    const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.plasterWall, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff4e2, roughness: 0.65 });
    const gardenMat = new THREE.MeshStandardMaterial({ color: 0x76c068, roughness: 0.9 });
    const skyMat = new THREE.MeshBasicMaterial({ color: 0xb7e4ff });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.15,
    });

    // Living Room & Hallway Hardwood Floors
    const livingFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 18.2), woodMat);
    livingFloor.position.set(-6.0, -0.1, 0);
    livingFloor.receiveShadow = true;
    this.group.add(livingFloor);

    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 8.2), woodMat);
    hallFloor.position.set(6.0, -0.1, 5.0);
    hallFloor.receiveShadow = true;
    this.group.add(hallFloor);

    // Kitchen Ceramic Tile Floor
    const kitchenFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 10.2), tileMat);
    kitchenFloor.position.set(6.0, -0.1, -4.0);
    kitchenFloor.receiveShadow = true;
    this.group.add(kitchenFloor);

    // Single broad ground physics floor
    const floorRb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.25, 0));
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(14, 0.25, 11).setCollisionGroups(0x0001ffff),
      floorRb
    );

    // Sunny outdoor garden & sky backdrop visible through windows
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(46, 36), gardenMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = -0.18;
    yard.receiveShadow = true;
    this.group.add(yard);

    const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), skyMat);
    skyBackdrop.position.set(0, 5, -14);
    this.group.add(skyBackdrop);

    // Exterior Walls (height 4.4m, open airy top, window cutouts on North wall)
    const wallH = 4.4;
    // South wall
    this.addStaticBox('Wall_South', 0, wallH * 0.5, 9.15, 24.6, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    // West wall
    this.addStaticBox('Wall_West', -12.15, wallH * 0.5, 0, 0.3, wallH, 18.6, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    // East wall
    this.addStaticBox('Wall_East', 12.15, wallH * 0.5, 0, 0.3, wallH, 18.6, wallMat, {
      losBlock: true,
      camBlock: true,
    });

    // North wall split around two sunny windows (Living Room & Kitchen Bay Window)
    this.addStaticBox('Wall_North_W', -9.8, wallH * 0.5, -9.15, 4.8, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    this.addStaticBox('Wall_North_Mid', -1.8, wallH * 0.5, -9.15, 7.6, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    this.addStaticBox('Wall_North_E', 9.2, wallH * 0.5, -9.15, 6.0, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    // Window sills & headers (Kitchen window x=4.5, Living window x=-6.4)
    this.addStaticBox('Win_Living_Lower', -6.5, 0.65, -9.15, 2.2, 1.3, 0.3, wallMat, { losBlock: true });
    this.addStaticBox('Win_Living_Upper', -6.5, 3.85, -9.15, 2.2, 1.1, 0.3, wallMat);
    const livGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.9, 0.06), glassMat);
    livGlass.position.set(-6.5, 2.3, -9.15);
    this.group.add(livGlass);

    this.addStaticBox('Win_Kit_Lower', 4.5, 0.68, -9.15, 3.6, 1.36, 0.3, wallMat, { losBlock: true });
    this.addStaticBox('Win_Kit_Upper', 4.5, 3.9, -9.15, 3.6, 1.0, 0.3, wallMat);
    const kitGlass = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.06), glassMat);
    kitGlass.position.set(4.5, 2.4, -9.15);
    this.group.add(kitGlass);

    // Interior Divider Wall along x = 0 with two wide archways
    this.addStaticBox('Div_North', 0, wallH * 0.5, -7.8, 0.28, wallH, 2.6, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    this.addStaticBox('Div_Center', 0, wallH * 0.5, 0.0, 0.28, wallH, 3.2, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    this.addStaticBox('Div_South', 0, wallH * 0.5, 7.8, 0.28, wallH, 2.6, wallMat, {
      losBlock: true,
      camBlock: true,
    });
    // Arch headers
    this.addStaticBox('Div_Arch_N', 0, 3.8, -4.0, 0.28, 1.2, 5.0, wallMat);
    this.addStaticBox('Div_Arch_S', 0, 3.8, 4.0, 0.28, 1.2, 5.0, wallMat);

    // Cozy wall baseboards
    this.addVisualBox('Trim_S', 0, 0.08, 8.98, 24, 0.16, 0.06, trimMat);
    this.addVisualBox('Trim_W', -11.98, 0.08, 0, 0.06, 0.16, 18, trimMat);
    this.addVisualBox('Trim_E', 11.98, 0.08, 0, 0.06, 0.16, 18, trimMat);

    // Outside cheerful low-poly garden bushes & tree visible through windows
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4da84c, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5032, roughness: 0.85 });
    for (const bx of [-6.8, -5.9, 3.2, 5.8]) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), leafMat);
      bush.position.set(bx, 0.4, -10.8);
      this.group.add(bush);
    }
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.1, 7), trunkMat);
    treeTrunk.position.set(4.6, 1.0, -12.4);
    this.group.add(treeTrunk);
    const treeCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), leafMat);
    treeCrown.position.set(4.6, 2.6, -12.4);
    this.group.add(treeCrown);
  }

  private buildLivingRoom(): void {
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x8d5736, roughness: 0.65 });
    const woodLight = new THREE.MeshStandardMaterial({ color: 0xb97b4c, roughness: 0.62 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc1, roughness: 0.85 });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff7b2e,
      emissive: 0xff5a18,
      emissiveIntensity: 0.9,
      roughness: 0.4,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      map: this.textures.fabricSofa,
      roughness: 0.85,
    });
    const rugMat = new THREE.MeshStandardMaterial({ map: this.textures.cozyRug, roughness: 0.9 });
    const tvMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.3 });

    // Woven Center Rug
    const rug = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 4.4), rugMat);
    rug.position.set(-6.0, 0.01, 1.8);
    rug.receiveShadow = true;
    this.group.add(rug);
    this.scratchTargets.push({
      id: 'scratch_rug',
      label: 'Living Room Rug',
      position: new THREE.Vector3(-6.0, 0.08, 1.8),
      radius: 1.5,
      points: 35,
      cooldown: 0,
      mesh: rug,
    });

    // Cozy wall art above the Sofa (South wall) & Wall clock (West wall)
    const frameWood = new THREE.MeshStandardMaterial({ color: 0x824f2e, roughness: 0.65 });
    const art1Mat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.85 });
    const art2Mat = new THREE.MeshStandardMaterial({ color: 0x67a99b, roughness: 0.85 });
    this.addVisualBox('WallArt_Frame1', -6.7, 2.35, 8.96, 1.05, 0.82, 0.06, frameWood);
    this.addVisualBox('WallArt_Canvas1', -6.7, 2.35, 8.92, 0.88, 0.66, 0.03, art1Mat);
    this.addVisualBox('WallArt_Frame2', -5.2, 2.35, 8.96, 0.92, 0.82, 0.06, frameWood);
    this.addVisualBox('WallArt_Canvas2', -5.2, 2.35, 8.92, 0.76, 0.66, 0.03, art2Mat);

    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16),
      frameWood
    );
    clockRim.rotation.z = Math.PI / 2;
    clockRim.position.set(-11.96, 2.45, 0.8);
    this.group.add(clockRim);
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.5 })
    );
    clockFace.rotation.z = Math.PI / 2;
    clockFace.position.set(-11.95, 2.45, 0.8);
    this.group.add(clockFace);

    // Cozy Kitten Basket (starting area at -3.2, 0, -1.2)
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.85 });
    const basketInner = new THREE.MeshStandardMaterial({ color: 0xffe4b8, roughness: 0.9 });
    this.addVisualBox('BasketBase', -3.2, 0.08, -1.2, 0.95, 0.16, 0.82, basketMat);
    this.addVisualBox('BasketCushion', -3.2, 0.17, -1.2, 0.78, 0.08, 0.66, basketInner);

    // Plush Sofa scratch target (sofa.glb attached once GLBs finish loading)
    this.scratchTargets.push({
      id: 'scratch_sofa',
      label: 'Sofa Cushion',
      position: new THREE.Vector3(-6.0, 0.65, 5.0),
      radius: 1.6,
      points: 40,
      cooldown: 0,
    });
    // Sofa collision boxes (seat + backrest + arms)
    this.addStaticBox('Sofa_Seat_Col', -6.0, 0.42, 5.18, 2.9, 0.42, 0.95, cushionMat, {
      climbable: true,
      castShadow: false,
    });
    // Make the physics box invisible (the GLB renders it!)
    this.group.children[this.group.children.length - 1].visible = false;
    this.addStaticBox('Sofa_Back_Col', -6.0, 0.86, 5.62, 2.95, 0.62, 0.28, cushionMat, {
      climbable: true,
      losBlock: true,
      castShadow: false,
    });
    this.group.children[this.group.children.length - 1].visible = false;

    // Coffee Table at (-6.0, 0, 2.1) with 0.42m clearance underneath so kitten can HIDE!
    this.addStaticBox('CoffeeTable_Top', -6.0, 0.50, 2.1, 2.2, 0.10, 1.15, woodLight, {
      climbable: true,
      hideClearanceY: 0.44,
    });
    for (const lx of [-6.95, -5.05]) {
      for (const lz of [1.62, 2.58]) {
        this.addStaticBox(`CoffeeLeg_${lx}_${lz}`, lx, 0.22, lz, 0.09, 0.44, 0.09, woodDark);
      }
    }

    // Side End Table next to Sofa at (-8.4, 0, 5.1) -> bridge to Bookshelf!
    this.addStaticBox('SideTable_Top', -8.4, 0.72, 5.1, 1.1, 0.10, 1.0, woodLight, {
      climbable: true,
      hideClearanceY: 0.65,
    });
    for (const lx of [-8.85, -7.95]) {
      for (const lz of [4.68, 5.52]) {
        this.addStaticBox(`SideLeg_${lx}_${lz}`, lx, 0.34, lz, 0.08, 0.68, 0.08, woodDark);
      }
    }

    // Stepped Bookshelf against West wall at x = -10.8, z = 4.8 (step-climbs up to y=2.85!)
    this.addStaticBox('Shelf_Back', -11.45, 1.48, 4.8, 0.14, 2.96, 3.0, woodDark, {
      losBlock: true,
      camBlock: true,
    });
    this.addStaticBox('Shelf_SideN', -10.75, 1.48, 3.35, 1.3, 2.96, 0.12, woodDark, { losBlock: true });
    this.addStaticBox('Shelf_SideS', -10.75, 1.48, 6.25, 1.3, 2.96, 0.12, woodDark, { losBlock: true });
    // Stepped climbable ledges (staggered out slightly so kitten can jump cleanly up!)
    this.addStaticBox('Shelf_Step1', -10.55, 1.12, 5.3, 1.45, 0.10, 1.6, woodLight, {
      climbable: true,
      restricted: true,
    });
    this.addStaticBox('Shelf_Step2', -10.55, 1.92, 4.3, 1.45, 0.10, 1.6, woodLight, {
      climbable: true,
      restricted: true,
    });
    this.addStaticBox('Shelf_Top', -10.75, 2.82, 4.8, 1.38, 0.12, 2.9, woodLight, {
      climbable: true,
      restricted: true,
    });
    // Cozy cushion on top of Bookshelf for Secret Spot #1
    this.addVisualBox('PerchCushion', -10.75, 2.92, 4.8, 0.85, 0.08, 0.85, new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.85 }));

    // TV Console along West wall at (-11.0, 0, -2.0)
    this.addStaticBox('TV_Console', -11.0, 0.36, -2.0, 0.9, 0.72, 2.8, woodDark, { climbable: true });
    this.addStaticBox('TV_Screen', -11.2, 1.18, -2.0, 0.12, 0.82, 1.5, tvMat);

    // Fireplace & Mantle on North wall at (-6.0, 0, -8.3)
    this.addStaticBox('Fireplace_Hearth', -6.0, 0.18, -8.0, 2.8, 0.36, 1.1, stoneMat, { climbable: true });
    this.addStaticBox('Fireplace_Body', -6.0, 1.85, -8.5, 2.2, 3.7, 0.8, stoneMat, { losBlock: true });
    this.addVisualBox('Fireplace_Embers', -6.0, 0.56, -8.12, 0.9, 0.35, 0.25, emberMat);
    this.addStaticBox('Fireplace_Mantle', -6.0, 1.32, -8.02, 2.5, 0.12, 0.72, woodDark, {
      climbable: true,
      restricted: true,
    });
    // Footstool Ottoman stepping stone near fireplace
    this.addStaticBox('Ottoman', -4.1, 0.27, -7.2, 0.85, 0.54, 0.85, cushionMat, { climbable: true });
  }

  private buildKitchenAndDining(): void {
    const counterWood = new THREE.MeshStandardMaterial({ color: 0xe3b888, roughness: 0.58 });
    const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x5c8b78, roughness: 0.72 });
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.35 });
    const diningWood = new THREE.MeshStandardMaterial({ color: 0xa66b41, roughness: 0.62 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xd97d48, roughness: 0.7 });

    // Dining Table at (4.5, 0, -3.5) with generous clearance underneath
    this.addStaticBox('DiningTable_Top', 4.5, 0.85, -3.5, 2.4, 0.10, 1.5, diningWood, {
      climbable: true,
      restricted: true,
      hideClearanceY: 0.78,
    });
    for (const lx of [3.42, 5.58]) {
      for (const lz of [-4.15, -2.85]) {
        this.addStaticBox(`DiningLeg_${lx}_${lz}`, lx, 0.40, lz, 0.10, 0.80, 0.10, diningWood);
      }
    }

    // 3 Dining Chairs (stepping stones to Dining Table & Window Sill!)
    const chairPos: Array<[number, number]> = [
      [3.1, -3.5],
      [4.5, -2.35],
      [4.5, -4.65],
    ];
    chairPos.forEach(([cx, cz], i) => {
      this.addStaticBox(`DiningChair_${i}`, cx, 0.46, cz, 0.62, 0.10, 0.62, chairMat, {
        climbable: true,
        hideClearanceY: 0.40,
      });
      this.addStaticBox(`DiningChairLegs_${i}`, cx, 0.21, cz, 0.48, 0.42, 0.48, diningWood);
    });

    // Bay Window Sill Platform (Secret Spot #3) at (4.5, 1.32, -8.35)
    this.addStaticBox('BayWindow_Bench', 4.5, 0.62, -6.4, 1.4, 0.12, 0.8, chairMat, { climbable: true });
    this.addStaticBox('BayWindow_Sill', 4.5, 1.28, -8.45, 3.2, 0.12, 0.95, counterWood, {
      climbable: true,
      restricted: true,
    });

    // Kitchen Countertops along East wall x = 11.0, z ∈ [-5.8, 0.2]
    this.addStaticBox('Kitchen_Cabinet', 11.15, 0.48, -2.8, 1.5, 0.96, 6.0, cabinetMat, { losBlock: true });
    this.addStaticBox('Kitchen_CounterTop', 11.05, 1.00, -2.8, 1.7, 0.10, 6.1, counterWood, {
      climbable: true,
      restricted: true,
    });
    // Kitchen Step Stool
    this.addStaticBox('Kitchen_Stool', 9.65, 0.27, -2.2, 0.72, 0.54, 0.72, chairMat, { climbable: true });

    // Spice/Microwave Shelf bridging Counter (1.05) -> Fridge Top (2.35)
    this.addStaticBox('Kitchen_SpiceShelf', 11.15, 1.62, -5.2, 1.35, 0.12, 1.15, counterWood, {
      climbable: true,
      restricted: true,
    });

    // Refrigerator at (11.1, 0, -7.2) height 2.32
    this.addStaticBox('Fridge', 11.1, 1.16, -7.2, 1.45, 2.32, 1.45, fridgeMat, {
      climbable: true,
      restricted: true,
      losBlock: true,
      camBlock: true,
    });
  }

  private buildHallwayAndStudy(): void {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb17748, roughness: 0.66 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x8d5837, roughness: 0.64 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xd9a870, roughness: 0.88 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xf4dca8, roughness: 0.6 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x73988b, roughness: 0.78 });

    // Hallway Shoe Bench at (3.2, 0, 8.1)
    this.addStaticBox('ShoeBench_Top', 3.2, 0.48, 8.1, 2.1, 0.10, 0.75, benchMat, {
      climbable: true,
      hideClearanceY: 0.40,
    });
    this.addStaticBox('ShoeBench_LegL', 2.25, 0.22, 8.1, 0.12, 0.44, 0.65, woodMat);
    this.addStaticBox('ShoeBench_LegR', 4.15, 0.22, 8.1, 0.12, 0.44, 0.65, woodMat);

    // Study Desk at (9.8, 0, 7.2) with hiding space underneath
    this.addStaticBox('StudyDesk_Top', 9.8, 0.84, 7.2, 2.2, 0.10, 1.2, deskMat, {
      climbable: true,
      restricted: true,
      hideClearanceY: 0.76,
    });
    this.addStaticBox('StudyDesk_LegL', 8.82, 0.40, 7.2, 0.12, 0.80, 1.05, woodMat);
    this.addStaticBox('StudyDesk_LegR', 10.78, 0.40, 7.2, 0.12, 0.80, 1.05, woodMat);

    // Study Chair (scratchable & climbable!)
    const studyChair = this.addStaticBox('StudyChair', 9.6, 0.48, 5.9, 0.72, 0.12, 0.72, benchMat, {
      climbable: true,
    });
    this.addStaticBox('StudyChairBase', 9.6, 0.22, 5.9, 0.3, 0.44, 0.3, deskMat);
    this.scratchTargets.push({
      id: 'scratch_study_chair',
      label: 'Study Chair',
      position: new THREE.Vector3(9.6, 0.56, 5.9),
      radius: 1.0,
      points: 35,
      cooldown: 0,
      mesh: studyChair,
    });

    // Cardboard Box Fort in Nook (x ~ 10.4, z ~ 2.6) -> Secret Spot #4!
    this.addStaticBox('Box_Low', 9.5, 0.32, 3.6, 1.1, 0.64, 1.1, boxMat, {
      climbable: true,
      losBlock: true,
    });
    this.addVisualBox('Box_Low_Tape', 9.5, 0.65, 3.6, 1.1, 0.01, 0.14, tapeMat);

    this.addStaticBox('Box_Mid', 10.6, 0.62, 3.5, 1.15, 1.24, 1.15, boxMat, {
      climbable: true,
      losBlock: true,
    });

    const topFort = this.addStaticBox('Box_Fort_Top', 10.6, 0.92, 2.2, 1.35, 1.84, 1.35, boxMat, {
      climbable: true,
      losBlock: true,
    });
    this.scratchTargets.push({
      id: 'scratch_box_fort',
      label: 'Cardboard Box',
      position: new THREE.Vector3(9.5, 0.66, 3.6),
      radius: 1.1,
      points: 35,
      cooldown: 0,
      mesh: topFort,
    });
  }

  private buildSecretSpots(): void {
    const defs: Array<Omit<SecretSpotDef, 'found' | 'markerGroup'>> = [
      {
        id: 'secret_bookshelf',
        name: 'Sunny Bookshelf Perch',
        room: 'Living Room',
        hint: 'Climb Sofa → Side Table → Bookshelf shelves',
        position: new THREE.Vector3(-10.75, 2.92, 4.8),
        radius: 0.95,
        points: 150,
      },
      {
        id: 'secret_fridge',
        name: 'Top-of-Fridge Treat Stash',
        room: 'Kitchen',
        hint: 'Hop Stool → Counter → Spice Shelf → Fridge Top',
        position: new THREE.Vector3(11.1, 2.38, -7.2),
        radius: 0.95,
        points: 175,
      },
      {
        id: 'secret_window',
        name: 'Garden Bay Window Sill',
        room: 'Dining Area',
        hint: 'Jump Dining Chair → Window Bench → Sunny Sill',
        position: new THREE.Vector3(4.5, 1.38, -8.45),
        radius: 1.0,
        points: 140,
      },
      {
        id: 'secret_boxfort',
        name: 'Cardboard Box Fort',
        room: 'Hallway Nook',
        hint: 'Scale the stacked moving boxes near the Study',
        position: new THREE.Vector3(10.6, 1.88, 2.2),
        radius: 0.95,
        points: 150,
      },
      {
        id: 'secret_mantle',
        name: 'Fireplace Mantle Trophy Ledge',
        room: 'Living Room',
        hint: 'Hop Ottoman → Fireplace Mantle',
        position: new THREE.Vector3(-6.0, 1.40, -8.02),
        radius: 0.95,
        points: 140,
      },
    ];

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd74d,
      emissive: 0xffaa1d,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffeaa0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.secretSpots = defs.map((d) => {
      const markerGroup = new THREE.Group();
      markerGroup.position.copy(d.position);

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
      star.position.y = 0.42;
      markerGroup.add(star);

      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.2, 12, 1, true), beamMat);
      beam.position.y = 0.6;
      markerGroup.add(beam);
      this.sunbeamMeshes.push(beam);

      this.group.add(markerGroup);
      return {
        ...d,
        found: false,
        markerGroup,
      };
    });
  }

  private spawnProps(): void {
    const placements: Array<{ kind: PropKind; x: number; y: number; z: number; color?: number }> = [
      // Living room Coffee Table
      { kind: 'vase', x: -5.95, y: 0.56, z: 2.08 },
      { kind: 'mug', x: -6.75, y: 0.56, z: 1.82 },
      { kind: 'mug', x: -5.32, y: 0.56, z: 2.28 },
      { kind: 'cookie_plate', x: -5.42, y: 0.56, z: 1.78 },
      { kind: 'teapot', x: -6.28, y: 0.56, z: 1.74 },
      { kind: 'book', x: -6.55, y: 0.56, z: 2.42, color: 0xd9594c },
      { kind: 'yarn', x: -4.8, y: 0.14, z: 1.1, color: 0xe64d6d },

      // Living room Side Table & Bookshelf (including high tiers!)
      { kind: 'mug', x: -8.12, y: 0.78, z: 4.82 },
      { kind: 'plant_pot', x: -8.62, y: 0.78, z: 5.32 },
      { kind: 'cookie_jar', x: -8.62, y: 0.78, z: 4.82 },
      { kind: 'vase', x: -10.45, y: 1.18, z: 5.5 },
      { kind: 'cat_figurine', x: -10.22, y: 1.18, z: 5.86 },
      { kind: 'book', x: -10.55, y: 1.18, z: 4.9, color: 0x3b8ea5 },
      { kind: 'book', x: -10.55, y: 1.98, z: 4.5, color: 0xf4a261 },
      { kind: 'treat_jar', x: -10.45, y: 1.98, z: 3.9 },
      { kind: 'teapot', x: -10.22, y: 1.98, z: 4.86 },
      { kind: 'cookie_jar', x: -10.55, y: 2.89, z: 3.85 },
      { kind: 'cat_figurine', x: -10.55, y: 2.89, z: 5.75 },

      // TV Console & Fireplace Mantle / Hearth
      { kind: 'plant_pot', x: -10.9, y: 0.73, z: -0.95 },
      { kind: 'cat_figurine', x: -10.76, y: 0.73, z: -1.65 },
      { kind: 'cookie_plate', x: -10.76, y: 0.73, z: -2.35 },
      { kind: 'vase', x: -10.9, y: 0.73, z: -3.05 },
      { kind: 'yarn', x: -8.8, y: 0.14, z: -1.8, color: 0x52b788 },
      { kind: 'teapot', x: -7.02, y: 1.39, z: -7.96 },
      { kind: 'vase', x: -6.55, y: 1.39, z: -8.0 },
      { kind: 'cat_figurine', x: -6.0, y: 1.39, z: -7.92 },
      { kind: 'plant_pot', x: -5.45, y: 1.39, z: -8.0 },
      { kind: 'cookie_jar', x: -4.95, y: 1.39, z: -7.96 },
      { kind: 'bowl', x: -4.95, y: 0.37, z: -7.68, color: 0xe9c46a },

      // Kitchen Dining Table & Window Sill
      { kind: 'vase', x: 4.5, y: 0.91, z: -3.5 },
      { kind: 'mug', x: 3.85, y: 0.91, z: -3.15 },
      { kind: 'mug', x: 5.1, y: 0.91, z: -3.85 },
      { kind: 'cereal', x: 4.95, y: 0.91, z: -3.1, color: 0xf6b93b },
      { kind: 'bowl', x: 3.95, y: 0.91, z: -3.85, color: 0x70c1b3 },
      { kind: 'plant_pot', x: 3.5, y: 1.35, z: -8.45 },
      { kind: 'plant_pot', x: 5.5, y: 1.35, z: -8.45 },

      // Kitchen Counter & Fridge Top
      { kind: 'treat_jar', x: 10.9, y: 1.06, z: -1.2 },
      { kind: 'mug', x: 10.85, y: 1.06, z: -2.1 },
      { kind: 'bowl', x: 10.95, y: 1.06, z: -3.0, color: 0xe76f51 },
      { kind: 'cereal', x: 11.0, y: 1.06, z: -4.1, color: 0x54a0ff },
      { kind: 'treat_jar', x: 11.0, y: 1.69, z: -5.2 },
      { kind: 'treat_jar', x: 11.1, y: 2.33, z: -7.2 },

      // Hallway & Study
      { kind: 'slipper', x: 2.7, y: 0.08, z: 7.4, color: 0x6c8ead },
      { kind: 'slipper', x: 3.3, y: 0.08, z: 7.35, color: 0x6c8ead },
      { kind: 'mug', x: 9.2, y: 0.90, z: 7.1 },
      { kind: 'book', x: 10.2, y: 0.90, z: 7.3, color: 0x9b5de5 },
      { kind: 'plant_pot', x: 10.5, y: 0.90, z: 6.95 },
      { kind: 'yarn', x: 10.6, y: 1.98, z: 2.2, color: 0xffb703 },
    ];

    placements.forEach((p, idx) => {
      this.createProp(idx, p.kind, p.x, p.y, p.z, p.color);
    });
  }

  private createProp(
    index: number,
    kind: PropKind,
    x: number,
    y: number,
    z: number,
    colorHex?: number
  ): void {
    let mesh: THREE.Object3D;
    let halfExtents = new THREE.Vector3(0.12, 0.14, 0.12);
    let fragile = false;
    let draggable = false;
    let points = 30;
    let shardColor = colorHex ?? 0x4ca3bd;
    let isSphere = false;
    let sphereRadius = 0.14;

    const isGlbFragile =
      kind === 'vase' ||
      kind === 'treat_jar' ||
      kind === 'plant_pot' ||
      kind === 'mug' ||
      kind === 'cookie_jar' ||
      kind === 'teapot' ||
      kind === 'cookie_plate' ||
      kind === 'cat_figurine';

    if (isGlbFragile) {
      const tpl = this.modelTemplates.get(kind);
      mesh = tpl ? tpl.clone() : new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 8));
      fragile = true;
      if (kind === 'vase') {
        halfExtents.set(0.13, 0.21, 0.13);
        points = 75;
        shardColor = 0x439eb8;
      } else if (kind === 'treat_jar') {
        halfExtents.set(0.13, 0.18, 0.13);
        points = 85;
        shardColor = 0xa7e3eb;
      } else if (kind === 'plant_pot') {
        halfExtents.set(0.15, 0.22, 0.15);
        points = 65;
        shardColor = 0xc96b45;
      } else if (kind === 'cookie_jar') {
        halfExtents.set(0.15, 0.21, 0.15);
        points = 95;
        shardColor = 0xf4e3c1;
      } else if (kind === 'teapot') {
        halfExtents.set(0.16, 0.15, 0.14);
        points = 80;
        shardColor = 0x73b08e;
      } else if (kind === 'cookie_plate') {
        halfExtents.set(0.17, 0.045, 0.17);
        points = 60;
        shardColor = 0xf0ece1;
      } else if (kind === 'cat_figurine') {
        halfExtents.set(0.10, 0.17, 0.10);
        points = 90;
        shardColor = 0xf5d47a;
      } else {
        halfExtents.set(0.08, 0.08, 0.08);
        points = 50;
        shardColor = 0xf7cc43;
      }
    } else if (kind === 'yarn') {
      isSphere = true;
      sphereRadius = 0.14;
      draggable = true;
      points = 25;
      const mat = new THREE.MeshStandardMaterial({ color: colorHex ?? 0xe64d6d, roughness: 0.9 });
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(sphereRadius, 1), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    } else if (kind === 'book') {
      halfExtents.set(0.16, 0.04, 0.12);
      points = 30;
      const g = new THREE.Group();
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08, 0.24),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 0xd9594c, roughness: 0.72 })
      );
      cover.castShadow = true;
      cover.receiveShadow = true;
      g.add(cover);
      mesh = g;
    } else if (kind === 'cereal') {
      halfExtents.set(0.11, 0.16, 0.06);
      points = 35;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.32, 0.12),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 0xf6b93b, roughness: 0.7 })
      );
      box.castShadow = true;
      box.receiveShadow = true;
      mesh = box;
    } else if (kind === 'bowl') {
      halfExtents.set(0.14, 0.07, 0.14);
      fragile = true;
      points = 45;
      shardColor = colorHex ?? 0x70c1b3;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.09, 0.13, 12),
        new THREE.MeshStandardMaterial({ color: shardColor, roughness: 0.35 })
      );
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      mesh = bowl;
    } else {
      // Slipper
      halfExtents.set(0.14, 0.06, 0.09);
      draggable = true;
      points = 25;
      const slip = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.17),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 0x6c8ead, roughness: 0.88 })
      );
      slip.castShadow = true;
      slip.receiveShadow = true;
      mesh = slip;
    }

    const spawnY = y + (isSphere ? sphereRadius : halfExtents.y) + 0.01;
    // Offset child GLB down by halfExtents.y so mesh center aligns with rigid body center
    if (isGlbFragile) {
      const wrapper = new THREE.Group();
      mesh.position.y = -halfExtents.y;
      wrapper.add(mesh);
      mesh = wrapper;
    }

    mesh.position.set(x, spawnY, z);
    this.group.add(mesh);

    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, spawnY, z)
      .setLinearDamping(0.35)
      .setAngularDamping(0.45);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = isSphere
      ? RAPIER.ColliderDesc.ball(sphereRadius).setRestitution(0.55).setDensity(0.8)
      : RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
          .setRestitution(0.25)
          .setDensity(1.1);
    colDesc.setCollisionGroups(0x00040005); // group 4, collides with world (1) and props (4), NOT player capsule (2)
    const collider = this.world.createCollider(colDesc, body);

    this.props.push({
      id: `prop_${kind}_${index}`,
      kind,
      mesh,
      body,
      collider,
      fragile,
      draggable,
      points,
      broken: false,
      knocked: false,
      spawnPos: new THREE.Vector3(x, spawnY, z),
      spawnQuat: new THREE.Quaternion(),
      settleTimer: 0.8,
      lastHitTime: 0,
      shardColor,
    });
  }

  public resetAllProps(): void {
    for (const p of this.props) {
      p.broken = false;
      p.knocked = false;
      p.settleTimer = 0.8;
      p.mesh.visible = true;
      p.collider.setEnabled(true);
      p.body.setEnabled(true);
      p.body.setTranslation({ x: p.spawnPos.x, y: p.spawnPos.y, z: p.spawnPos.z }, true);
      p.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      p.mesh.position.copy(p.spawnPos);
      p.mesh.quaternion.copy(p.spawnQuat);
    }
    for (const s of this.scratchTargets) {
      s.cooldown = 0;
    }
  }

  public updateVisuals(time: number): void {
    for (const spot of this.secretSpots) {
      if (spot.markerGroup) {
        const star = spot.markerGroup.children[0];
        if (star) {
          star.rotation.y = time * 1.8;
          star.position.y = 0.42 + Math.sin(time * 2.5) * 0.08;
          star.visible = !spot.found;
        }
        const beam = spot.markerGroup.children[1] as THREE.Mesh | undefined;
        if (beam) {
          const mat = beam.material as THREE.MeshBasicMaterial;
          mat.opacity = spot.found ? 0.05 : 0.15 + Math.sin(time * 2.0) * 0.04;
        }
      }
    }
  }
}
