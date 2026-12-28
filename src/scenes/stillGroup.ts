import { Group } from 'three';

/**
 * Bryły, które stoją w miejscu. Biblioteka w każdej klatce liczy od nowa położenie każdego obiektu, a tutaj
 * robi to raz, przy pierwszym rysowaniu. Potem nie wolno już przesuwać ani grupy, ani tego, w czym leży.
 */
export class StillGroup extends Group {
  private isPlaced = false;

  override updateMatrixWorld(): void {
    if (!this.isPlaced) {
      this.isPlaced = true;
      super.updateMatrixWorld(true);
    }
  }
}
