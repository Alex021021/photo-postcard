declare module 'jpeg-js' {
  export function decode(
    jpegData: Uint8Array | Buffer,
    opts?: { useTArray?: boolean; formatAsRGBA?: boolean },
  ): { width: number; height: number; data: Uint8Array }
  export function encode(
    img: { data: Uint8Array | Buffer; width: number; height: number },
    quality?: number,
  ): { data: Uint8Array | Buffer; width: number; height: number }
}

declare module 'pngjs' {
  export class PNG {
    width: number
    height: number
    data: Buffer
    constructor(opts: { width: number; height: number })
    static sync: {
      read(buffer: Buffer): PNG
      write(png: PNG): Buffer
    }
  }
}
