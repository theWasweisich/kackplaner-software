import {Style, Avatar} from '@dicebear/core';
import lorelei from '@dicebear/styles/lorelei.json' with { type: 'json' };
import sharp from "sharp";

const AVATAR_SIZE = 256;
const AVATAR_CONTENT_TYPE = "image/jpeg";
const AVATAR_JPEG_QUALITY = 85;

const style = new Style(lorelei);

async function generateAvatar(seed: string): Promise<Buffer> {

    const svg = new Avatar(style, { seed: seed, size: AVATAR_SIZE }).toString();
    return await normalizeAvatar(Buffer.from(svg));
    // return await sharp(Buffer.from(svg))
    //     .jpeg({ quality: 85 })
    //     .toBuffer();
}

async function normalizeAvatar(input: Buffer): Promise<Buffer> {
    return await sharp(input)
        .rotate()
        .resize({
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            fit: "cover"
        })
        .jpeg({ quality: AVATAR_JPEG_QUALITY })
        .toBuffer();
}

export {
    normalizeAvatar,
    generateAvatar,
    AVATAR_SIZE,
    AVATAR_CONTENT_TYPE
}