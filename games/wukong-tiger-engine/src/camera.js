// Powered by 3a/3d OrbitCamera configured for Wukong CamID 402/403 (7.2m / 2.2m) & StraightCam 202200 (8.5m).
import { OrbitCamera } from "3a/3d";

export class OrbitCam extends OrbitCamera {
  constructor(camera, world, occluders = []) {
    super(camera, world, occluders, {
      distance: 7.2,
      lockDistance: 8.5,
      height: 2.2,
      sens: 0.0024,
    });
  }
}
