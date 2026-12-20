export {}

declare global {
  namespace App {
    interface PageState {
      productOrigin?: { card: 'catalog' | 'carousel'; top: number; left: number }
    }
  }
}
