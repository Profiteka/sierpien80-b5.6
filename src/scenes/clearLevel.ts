import { InstancedMesh, Mesh, type MeshBasicMaterial, type MeshLambertMaterial, type Object3D } from '@iwsdk/core';

/**
 * Usuwa obiekty sceny i zwalnia zajętą przez nie pamięć karty graficznej. Biblioteka robi to tylko
 * dla modeli, które sama wczytała, a gracz może uruchomić scenę wiele razy.
 */
export function clearLevel(root: Object3D): void {
  root.traverse((object) => {
    if (object instanceof Mesh) {
      const material: MeshBasicMaterial | MeshLambertMaterial = object.material;
      object.geometry.dispose();
      material.map?.dispose();
      material.dispose();
      if (object instanceof InstancedMesh) {
        object.dispose();
      }
    }
  });
  root.clear();
}
