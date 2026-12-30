# Juichi Nishimura — Portfolio

[View the portfolio](https://juntendo11.github.io/JuntendoWebPortfolio/)

An electrical engineering, 3DCG and VR portfolio built with HTML, CSS and JavaScript. It runs directly on GitHub Pages. The site uses relative paths, locally hosted fonts and media, and no build tools.

## Preview

Open `index.html` in a browser. To test from an HTTP server, run `python -m http.server 8000 --bind 127.0.0.1` in this folder and open [localhost](http://127.0.0.1:8000/).

## Publish on GitHub Pages

GitHub Pages serves the root of the `main` branch of [Juntendo11/JuntendoWebPortfolio](https://github.com/Juntendo11/JuntendoWebPortfolio). To publish an update, preview your changes locally, then commit and push the site files.

```sh
git add .gitignore .nojekyll README.md index.html styles.css site.js projects.js assets
git diff --cached --stat
git commit -m "Update portfolio"
git push origin main
```

Check the [deployment status](https://github.com/Juntendo11/JuntendoWebPortfolio/actions) after pushing. Keep `index.html` and `.nojekyll` at the repository root. The current site loads its media from `assets/`. The older `images/` directory remains available for existing links.

## Edit the portfolio

- Change the introduction, headset caption, profile and social links in `index.html`.
- Edit **Professional experience** in the `internships` list in `projects.js`. The section appears below the interactive headset and above the project galleries. Each internship includes an organization, role and summary alongside its video preview.
- Edit the `vr`, `cg` and `electronics` galleries in `projects.js`. Each gallery shows the first three entries and provides a **View all** button for any remaining projects. The list order controls **Next project** in the viewer. Keep the `headset` entry first in VR to feature its photo in the center on desktop and at the top on mobile.
- Each entry has a unique ID, title, short field label, image path relative to `assets/`, alt text and a description. Optional video names omit the `.mp4` extension. The duration label is displayed on the thumbnail.
- Edit the dark palette and layout in `styles.css`. The 3B project shows the physical prototype. The interactive **DIY VR Headset** shows its 3D-printed parts in contrasting presentation colors.
- The [3B headset](https://github.com/Juntendo11/3BVRHeadset) and [OpenGL engine](https://github.com/Juntendo11/OpenGL3DEngine) have separate repositories. Project background and social links also appear on [Juntendo’s portfolio](https://juntendo11.github.io/JuntendoWebPortfolio/).

## 3B CAD viewer

Drag the headset or use the arrow keys to rotate it. Choose **Assemble** or **Explode** to move the parts. Use **Reset view** or the Home key to restore the starting angle.

Click the face plate, face tracker, battery drawer, electronics or optics, or open **Parts** to choose from the list. **Close-up** shows a single example you can rotate. **In headset** highlights every instance in the exploded assembly. Press Escape to return to the previous view. Browsers without WebGL 2 can still switch between the two rendered views.

The 14 printed parts use 11 original STL meshes packed into `assets/VR3DModels/meshes.js`. The v2 screen holders, lens retainers with mounting holes and strap arms appear in pairs. The tracker body and battery drawer share a hinge position on the existing connector. The drawer slides out along its guide rails. The assembly file `source/headset-parts.json` defines the part positions for both WebGL and Blender. It scales `facePlate.stl` from meters to millimeters.

The 19 additional components in `assets/VR3DModels/hardware.js` include an IMU, two ESP32-S3 boards, an Arduino Pro Micro, two eye cameras, eight IR LEDs, two lenses, two LCD panels and a display driver. Their shapes and placement are visual approximations based on the teardown footage and the printed mounts. Use the original hardware drawings for engineering dimensions.

The design workspace contains the STL files, scripts and editable `source/3B-Hardware.blend` scene. From the project root, run `python source/pack-headset.py` for STL changes or `python source/make-hardware.py` for electronics and optics changes. Run `blender -b --factory-startup -P source/render-headset.py -- final` to regenerate the scene and PNGs, then export the two PNGs as `3b-assembled.webp` and `3b-exploded.webp` in `assets/renders/`. The deployment package already includes the generated assets.

Inter and IBM Plex Mono are bundled with their Open Font Licenses in `assets/fonts/`.
