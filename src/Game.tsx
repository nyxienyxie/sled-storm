import { useEffect, useRef } from 'react';
import { Engine, Scene, FollowCamera, HemisphericLight, Vector3, MeshBuilder, StandardMaterial, Color3, Color4, HavokPlugin, PhysicsImpostor, SceneLoader, Sound } from '@babylonjs/core';
import HavokPhysics from '@babylonjs/havok';
import '@babylonjs/loaders/glTF';

const Game = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputMap = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    const createScene = async () => {
      if (canvasRef.current) {
        const engine = new Engine(canvasRef.current, true);
        const scene = new Scene(engine);
        scene.clearColor = new Color4(0, 0.5, 0.85, 1);

        const havokInstance = await HavokPhysics();
        const havokPlugin = new HavokPlugin(true, havokInstance);
        scene.enablePhysics(new Vector3(0, -9.81, 0), havokPlugin);

        const light = new HemisphericLight('light1', new Vector3(0, 1, 0), scene);
        light.intensity = 0.7;

        const skybox = MeshBuilder.CreateBox("skyBox", { size: 1000.0 }, scene);
        const skyboxMaterial = new StandardMaterial("skyBox", scene);
        skyboxMaterial.backFaceCulling = false;
        skyboxMaterial.emissiveColor = new Color3(0, 0.5, 0.85);
        skybox.material = skyboxMaterial;
        skybox.infiniteDistance = true;

        for (let i = 0; i < 20; i++) {
          const x = Math.random() * 90 - 45;
          const z = Math.random() * 90 - 45;
          const height = Math.random() * 10 + 5;
          const tree = MeshBuilder.CreateCylinder(`tree${i}`, { height, diameterTop: 0, diameterBottom: 2 }, scene);
          tree.position = new Vector3(x, height / 2, z);
          tree.physicsImpostor = new PhysicsImpostor(tree, PhysicsImpostor.CylinderImpostor, { mass: 0 }, scene);
        }

        for (let i = 0; i < 20; i++) {
          const x = Math.random() * 90 - 45;
          const z = Math.random() * 90 - 45;
          const radius = Math.random() * 2 + 1;
          const rock = MeshBuilder.CreateSphere(`rock${i}`, { diameter: radius * 2 }, scene);
          rock.position = new Vector3(x, radius, z);
          rock.physicsImpostor = new PhysicsImpostor(rock, PhysicsImpostor.SphereImpostor, { mass: 0 }, scene);
        }

        const ground = MeshBuilder.CreateGround('ground1', { width: 100, height: 100, subdivisions: 2 }, scene);
        ground.physicsImpostor = new PhysicsImpostor(ground, PhysicsImpostor.BoxImpostor, { mass: 0, restitution: 0.9 }, scene);
        const groundMaterial = new StandardMaterial('groundMaterial', scene);
        groundMaterial.diffuseColor = new Color3(0.5, 0.5, 0.5);
        ground.material = groundMaterial;

        const { meshes } = await SceneLoader.ImportMeshAsync('', '/src/assets/', 'snowmobile.glb', scene);
        const player = meshes[0];
        player.name = 'player';
        player.position.y = 1;
        player.scaling.scaleInPlace(2);
        player.physicsImpostor = new PhysicsImpostor(player, PhysicsImpostor.BoxImpostor, { mass: 1, restitution: 0.9 }, scene);

        const camera = new FollowCamera('camera1', new Vector3(0, 5, -10), scene);
        camera.lockedTarget = player;
        camera.radius = 20;
        camera.heightOffset = 10;
        camera.rotationOffset = 0;
        camera.cameraAcceleration = 0.05;
        camera.maxCameraSpeed = 10;
        camera.attachControl(canvasRef.current, true);

        const onKeyDown = (event: KeyboardEvent) => {
          inputMap.current[event.key] = true;
        };
        const onKeyUp = (event: KeyboardEvent) => {
          inputMap.current[event.key] = false;
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        const force = 10;
        const turnForce = 0.5;

        const engineSound = new Sound('engineSound', '/src/assets/snowmobile.glb', scene, null, { loop: true, autoplay: false });

        engine.runRenderLoop(() => {
          if (inputMap.current['w'] || inputMap.current['ArrowUp']) {
            if (!engineSound.isPlaying) {
              engineSound.play();
            }
            player.physicsImpostor?.applyForce(player.forward.scale(force), player.getAbsolutePosition());
          } else {
            if (engineSound.isPlaying) {
              engineSound.stop();
            }
          }
          if (inputMap.current['s'] || inputMap.current['ArrowDown']) {
            player.physicsImpostor?.applyForce(player.forward.scale(-force), player.getAbsolutePosition());
          }
          if (inputMap.current['a'] || inputMap.current['ArrowLeft']) {
            player.physicsImpostor?.applyTorque(new Vector3(0, -turnForce, 0));
          }
          if (inputMap.current['d'] || inputMap.current['ArrowRight']) {
            player.physicsImpostor?.applyTorque(new Vector3(0, turnForce, 0));
          }
          scene.render();
        });

        window.addEventListener('resize', () => {
          engine.resize();
        });

        return () => {
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          engine.dispose();
        };
      }
    };
    createScene();
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default Game;
