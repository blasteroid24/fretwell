#!/bin/sh
# Blender export -> small web model and web images. Run from the project root.
set -e
pnpm exec gltf-transform optimize blender/guitar_raw.glb public/models/guitar.glb --compress meshopt --texture-compress webp --texture-size 2048 \
  --join false --flatten false --instance false --palette false --simplify false
node -e "for (const n of ['bridge','headstock']) require('sharp')('blender/renders/'+n+'.png').resize(1050).webp({quality:86}).toFile('public/img/'+n+'.webp')"
