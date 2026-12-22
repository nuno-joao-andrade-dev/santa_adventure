/**
 * Procedural 16-bit/32-bit pixel-art texture generator.
 * Bakes crisp pixel textures in BootScene so there are zero missing assets.
 */
export class TextureFactory {
    static createAll(scene) {
        this.makeParticle(scene, 'particle_snow', 4, 4, '#ffffff');
        this.makeParticle(scene, 'particle_star', 6, 6, '#ffd700');
        this.makeParticle(scene, 'particle_spark', 8, 8, '#00e5ff');
        this.makeParticle(scene, 'particle_ember', 6, 6, '#ff595e');

        this.makeSleigh(scene);
        this.makeGift(scene, 'gift_red', '#e63946', '#ffd700');
        this.makeGift(scene, 'gift_green', '#2ec4b6', '#ff3b7f');
        this.makeGift(scene, 'gift_gold', '#ffd700', '#e63946');
        this.makeSnowball(scene);
        this.makeLaserBolt(scene);

        this.makeChimney(scene, 'chimney_standard', '#9e2a2b', '#e09f3e', '#ff9f1c');
        this.makeChimney(scene, 'chimney_golden', '#c99700', '#fff3b0', '#ffd700');
        this.makeChimney(scene, 'chimney_blocked', '#3d3d48', '#22222a', '#ff3b30');
        this.makeChimney(scene, 'chimney_express', '#1d3557', '#a8dadc', '#00e5ff');
        this.makeChimney(scene, 'chimney_moving', '#4a4e69', '#f2e9e4', '#ff6b35');
        this.makeChimney(scene, 'chimney_prism', '#2b124c', '#c77dff', '#56f09f');

        this.makeSpire(scene);
        this.makeOwl(scene);
        this.makeStormCloud(scene);
        this.makeDrone(scene);
        this.makeYetiCub(scene);
        this.makeIceShard(scene);

        this.makeBossYeti(scene);
        this.makeBossTrain(scene);
        this.makeBossKrampus(scene);

        this.makePowerup(scene, 'pu_milk', '#ffffff', '#c68b59');
        this.makePowerup(scene, 'pu_sack', '#e63946', '#ffd700');
        this.makePowerup(scene, 'pu_shield', '#ff2a85', '#ff9f1c');
        this.makePowerup(scene, 'pu_turbo', '#00e5ff', '#ffffff');

        this.makeHeart(scene);
        this.makeShieldIcon(scene);
    }

    static createCanvas(scene, key, w, h, drawFn) {
        if (scene.textures.exists(key)) return;
        const tex = scene.textures.createCanvas(key, w, h);
        const ctx = tex.getContext();
        ctx.imageSmoothingEnabled = false;
        drawFn(ctx, w, h);
        tex.refresh();
    }

    static makeParticle(scene, key, w, h, color) {
        this.createCanvas(scene, key, w, h, (ctx) => {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, w, h);
        });
    }

    static makeSleigh(scene) {
        this.createCanvas(scene, 'sleigh', 76, 38, (ctx) => {
            // Reins
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(36, 17, 16, 2);

            // Reindeer body
            ctx.fillStyle = '#8d5524';
            ctx.fillRect(50, 16, 16, 9);
            ctx.fillRect(62, 10, 7, 8);
            // Legs
            ctx.fillRect(51, 25, 3, 7);
            ctx.fillRect(61, 25, 3, 7);
            // Antlers
            ctx.fillStyle = '#d4a373';
            ctx.fillRect(62, 4, 2, 6);
            ctx.fillRect(60, 5, 6, 2);
            ctx.fillRect(66, 3, 2, 4);
            // Glowing beacon nose
            ctx.fillStyle = '#ff2a55';
            ctx.fillRect(69, 12, 5, 5);
            ctx.fillStyle = '#ffccd5';
            ctx.fillRect(70, 13, 2, 2);

            // Sleigh gold runners
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(4, 31, 36, 3);
            ctx.fillRect(38, 28, 4, 4);
            ctx.fillRect(10, 27, 3, 4);
            ctx.fillRect(28, 27, 3, 4);

            // Sleigh crimson body
            ctx.fillStyle = '#c1121f';
            ctx.fillRect(4, 16, 34, 12);
            ctx.fillStyle = '#e63946';
            ctx.fillRect(6, 18, 30, 8);
            // Gold trim
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(4, 16, 34, 2);
            ctx.fillRect(35, 13, 4, 6);

            // Gift sack in back
            ctx.fillStyle = '#7f4f24';
            ctx.fillRect(5, 8, 12, 10);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(7, 10, 4, 4);
            ctx.fillStyle = '#2ec4b6';
            ctx.fillRect(11, 7, 5, 5);

            // Santa torso & beard
            ctx.fillStyle = '#e63946';
            ctx.fillRect(19, 10, 11, 8);
            ctx.fillStyle = '#ffcdb2';
            ctx.fillRect(22, 6, 6, 5);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(21, 9, 8, 5);
            // Santa hat
            ctx.fillStyle = '#e63946';
            ctx.fillRect(20, 3, 9, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(20, 5, 9, 2);
            ctx.fillRect(18, 4, 3, 3);
        });
    }

    static makeGift(scene, key, boxColor, ribbonColor) {
        this.createCanvas(scene, key, 18, 18, (ctx) => {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 2, 18, 16);
            ctx.fillStyle = boxColor;
            ctx.fillRect(1, 3, 16, 14);
            ctx.fillStyle = ribbonColor;
            ctx.fillRect(7, 3, 4, 14);
            ctx.fillRect(1, 8, 16, 4);
            // Bow on top
            ctx.fillRect(5, 0, 3, 3);
            ctx.fillRect(10, 0, 3, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(3, 5, 2, 2);
        });
    }

    static makeSnowball(scene) {
        this.createCanvas(scene, 'snowball', 14, 14, (ctx) => {
            ctx.fillStyle = '#90e0ef';
            ctx.fillRect(2, 1, 10, 12);
            ctx.fillRect(1, 2, 12, 10);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(3, 2, 8, 9);
            ctx.fillRect(2, 3, 9, 7);
        });
    }

    static makeLaserBolt(scene) {
        this.createCanvas(scene, 'laser_bolt', 26, 8, (ctx) => {
            ctx.fillStyle = '#ff2a85';
            ctx.fillRect(0, 1, 26, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(2, 3, 22, 2);
        });
    }

    static makeChimney(scene, key, brickColor, rimColor, glowColor) {
        this.createCanvas(scene, key, 48, 44, (ctx) => {
            // Subtle warm top glow
            ctx.fillStyle = glowColor;
            ctx.globalAlpha = 0.35;
            ctx.fillRect(6, 0, 36, 8);
            ctx.globalAlpha = 1;

            // Chimney lip/rim
            ctx.fillStyle = rimColor;
            ctx.fillRect(2, 6, 44, 8);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(4, 6, 12, 3);
            ctx.fillRect(30, 6, 14, 3);

            // Chimney shaft
            ctx.fillStyle = brickColor;
            ctx.fillRect(6, 14, 36, 30);

            // Brick mortar detail
            ctx.fillStyle = 'rgba(0,0,0,0.32)';
            ctx.fillRect(6, 22, 36, 2);
            ctx.fillRect(6, 32, 36, 2);
            ctx.fillRect(18, 14, 2, 8);
            ctx.fillRect(30, 24, 2, 8);
            ctx.fillRect(16, 34, 2, 10);

            // Glowing hearth opening indicator
            ctx.fillStyle = glowColor;
            ctx.fillRect(10, 8, 28, 4);
        });
    }

    static makeSpire(scene) {
        this.createCanvas(scene, 'spire', 36, 110, (ctx) => {
            // Layered snow-capped evergreen pine
            ctx.fillStyle = '#1b4332';
            for (let i = 0; i < 4; i++) {
                const y = 8 + i * 22;
                const half = 6 + i * 4;
                ctx.fillRect(18 - half, y, half * 2, 24);
                ctx.fillStyle = '#2d6a4f';
                ctx.fillRect(18 - half + 2, y + 2, half * 2 - 6, 18);
                ctx.fillStyle = '#e0fbfc';
                ctx.fillRect(18 - half, y, half * 2, 5);
                ctx.fillStyle = '#1b4332';
            }
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(14, 94, 8, 16);
        });
    }

    static makeOwl(scene) {
        this.createCanvas(scene, 'owl', 34, 26, (ctx) => {
            // Wings
            ctx.fillStyle = '#adb5bd';
            ctx.fillRect(0, 6, 34, 9);
            ctx.fillStyle = '#f8f9fa';
            ctx.fillRect(8, 3, 18, 20);
            // Angry eyebrows & golden eyes
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(11, 8, 4, 4);
            ctx.fillRect(19, 8, 4, 4);
            ctx.fillStyle = '#000000';
            ctx.fillRect(12, 9, 2, 2);
            ctx.fillRect(20, 9, 2, 2);
            // Beak
            ctx.fillStyle = '#ff9f1c';
            ctx.fillRect(15, 13, 4, 4);
        });
    }

    static makeStormCloud(scene) {
        this.createCanvas(scene, 'storm_cloud', 68, 36, (ctx) => {
            ctx.fillStyle = '#343a40';
            ctx.fillRect(10, 10, 48, 20);
            ctx.fillRect(18, 4, 32, 24);
            ctx.fillRect(4, 16, 60, 14);
            ctx.fillStyle = '#6c757d';
            ctx.fillRect(20, 6, 26, 8);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(30, 26, 8, 8);
        });
    }

    static makeDrone(scene) {
        this.createCanvas(scene, 'drone', 34, 24, (ctx) => {
            ctx.fillStyle = '#4cc9f0';
            ctx.fillRect(6, 5, 22, 14);
            ctx.fillStyle = '#1d3557';
            ctx.fillRect(9, 8, 16, 8);
            // Glowing red eye
            ctx.fillStyle = '#ff2a55';
            ctx.fillRect(10, 10, 6, 4);
            // Rotors
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(2, 2, 10, 3);
            ctx.fillRect(22, 2, 10, 3);
        });
    }

    static makeYetiCub(scene) {
        this.createCanvas(scene, 'yeti_cub', 30, 32, (ctx) => {
            ctx.fillStyle = '#caf0f8';
            ctx.fillRect(5, 6, 20, 24);
            ctx.fillStyle = '#90e0ef';
            ctx.fillRect(8, 2, 14, 10);
            ctx.fillStyle = '#e63946';
            ctx.fillRect(6, 14, 18, 4); // red scarf
            ctx.fillStyle = '#000000';
            ctx.fillRect(10, 6, 3, 3);
            ctx.fillRect(17, 6, 3, 3);
        });
    }

    static makeIceShard(scene) {
        this.createCanvas(scene, 'ice_shard', 16, 22, (ctx) => {
            ctx.fillStyle = '#00e5ff';
            ctx.fillRect(6, 0, 4, 22);
            ctx.fillRect(3, 4, 10, 14);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(7, 3, 2, 14);
        });
    }

    static makeBossYeti(scene) {
        this.createCanvas(scene, 'boss_yeti', 104, 96, (ctx) => {
            // Thundercloud sled
            ctx.fillStyle = '#495057';
            ctx.fillRect(8, 66, 88, 24);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(20, 74, 64, 6);
            // Giant Yeti body
            ctx.fillStyle = '#caf0f8';
            ctx.fillRect(18, 18, 68, 52);
            ctx.fillStyle = '#90e0ef';
            ctx.fillRect(28, 6, 48, 26);
            // Horns
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(20, 4, 8, 12);
            ctx.fillRect(76, 4, 8, 12);
            // Glowing red eyes & scarf weakpoint
            ctx.fillStyle = '#ff2a55';
            ctx.fillRect(36, 16, 8, 6);
            ctx.fillRect(58, 16, 8, 6);
            ctx.fillRect(24, 34, 56, 10);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(46, 36, 12, 6);
        });
    }

    static makeBossTrain(scene) {
        this.createCanvas(scene, 'boss_train', 168, 78, (ctx) => {
            // Armored boiler
            ctx.fillStyle = '#2b2d42';
            ctx.fillRect(12, 24, 144, 42);
            ctx.fillStyle = '#d90429';
            ctx.fillRect(18, 30, 90, 26);
            // Cab
            ctx.fillStyle = '#8d99ae';
            ctx.fillRect(112, 12, 44, 48);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(120, 20, 24, 16);
            // Smokestacks (target chimneys!)
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(28, 6, 22, 18);
            ctx.fillRect(68, 6, 22, 18);
            ctx.fillStyle = '#ff6b35';
            ctx.fillRect(32, 6, 14, 6);
            ctx.fillRect(72, 6, 14, 6);
            // Wheels
            ctx.fillStyle = '#edf2f4';
            for (let i = 0; i < 4; i++) {
                ctx.fillRect(22 + i * 36, 62, 18, 14);
            }
        });
    }

    static makeBossKrampus(scene) {
        this.createCanvas(scene, 'boss_krampus', 136, 108, (ctx) => {
            // Dirigible balloon hull
            ctx.fillStyle = '#3c096c';
            ctx.fillRect(16, 10, 104, 48);
            ctx.fillStyle = '#7b2cbf';
            ctx.fillRect(24, 16, 88, 36);
            // Brass ribs & rivets
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(16, 30, 104, 6);
            ctx.fillRect(46, 10, 6, 48);
            ctx.fillRect(84, 10, 6, 48);
            // Gondola / Krampus-Bot turret
            ctx.fillStyle = '#2b2d42';
            ctx.fillRect(34, 60, 68, 40);
            // Glowing Aurora Furnace Core
            ctx.fillStyle = '#56f09f';
            ctx.fillRect(54, 68, 28, 22);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(62, 74, 12, 10);
            // Twin Nutcracker Cannons
            ctx.fillStyle = '#ff2a55';
            ctx.fillRect(12, 68, 22, 12);
            ctx.fillRect(12, 86, 22, 12);
        });
    }

    static makePowerup(scene, key, primary, secondary) {
        this.createCanvas(scene, key, 24, 24, (ctx) => {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(2, 2, 20, 20);
            ctx.fillStyle = primary;
            ctx.fillRect(4, 4, 16, 16);
            ctx.fillStyle = secondary;
            ctx.fillRect(8, 8, 8, 8);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(10, 0, 4, 4);
        });
    }

    static makeHeart(scene) {
        this.createCanvas(scene, 'heart', 20, 18, (ctx) => {
            ctx.fillStyle = '#ff2a55';
            ctx.fillRect(2, 2, 6, 6);
            ctx.fillRect(12, 2, 6, 6);
            ctx.fillRect(0, 4, 20, 6);
            ctx.fillRect(3, 10, 14, 4);
            ctx.fillRect(6, 14, 8, 3);
            ctx.fillStyle = '#ffccd5';
            ctx.fillRect(4, 4, 3, 3);
        });
    }

    static makeShieldIcon(scene) {
        this.createCanvas(scene, 'shield_icon', 18, 18, (ctx) => {
            ctx.fillStyle = '#00e5ff';
            ctx.fillRect(2, 2, 14, 10);
            ctx.fillRect(4, 12, 10, 3);
            ctx.fillRect(7, 15, 4, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(5, 4, 8, 4);
        });
    }
}
