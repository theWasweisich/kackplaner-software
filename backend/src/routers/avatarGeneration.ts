import {Style, Avatar} from '@dicebear/core';
import lorelei from '@dicebear/styles/lorelei.json' with { type: 'json' };
import sharp from "sharp";

const style = new Style(lorelei);

export async function generateAvatar(seed: string): Promise<Buffer> {

    const svg = new Avatar(style, { seed: seed, size: 256 }).toString();
    return await sharp(Buffer.from(svg))
        .jpeg({ quality: 85 })
        .toBuffer();
}