// Each gallery and its project viewer share the same order.
const galleries = {
  vr: [
    {
      id: "headset", title: "3B VR Headset",
      field: "DIY hardware · Eye tracking",
      image: "VR/DIY VR Headset - Thumbnail.png", alt: "A black 3B headset with a white adjustable head strap",
      video: "headset", duration: "2:00", repo: "3BVRHeadset",
      text: "I built the Big Black Box around two displays and a pair of Fresnel lenses. It uses ESP32-S3 cameras for eye tracking and Babble for mouth tracking. In this video, I compare its size with other headsets, then take it apart to show how the electronics fit inside."
    },
    {
      id: "moglove", title: "MoGlove",
      field: "Motion capture · Machine learning",
      image: "img/moglove.jpg", alt: "Black motion capture glove with sensors wired to a wrist-mounted module",
      video: "moglove-training", duration: "0:08",
      text: "This motion capture glove uses an ESP32 and a trained model to recognize hand gestures. The demo shows how I collected training examples while wearing the glove at my workbench."
    },
    {
      id: "tracking", title: "Hand Tracking for Rehab",
      field: "VR research · Hand tracking",
      image: "img/thesis-hand-tracking.jpg", alt: "A seated participant wearing a VR headset with hands raised",
      video: "hand-tracking", duration: "0:07",
      text: "For my thesis, I explored hand tracking for stroke rehabilitation in VR. I combined tracking from the Quest 3 and Leap Motion with principal component analysis and machine learning to recognize gestures. The demo shows the movements on a virtual hand."
    }
  ],
  cg: [
    {
      id: "studio", title: "Motion Capture Studio",
      field: "Environment art · Blender",
      image: "img/mocap-studio.jpg", alt: "A rendered capture studio with overhead trusses and a green cyclorama",
      text: "I modeled this game-ready studio in Blender and textured it in Substance Painter. The steel trusses frame a bright green capture area, with a darker workstation on the opposite side of the room."
    },
    {
      id: "egypt", title: "Egyptian Bedroom",
      field: "Architectural visualization · Commission",
      image: "img/egyptian-bedroom.jpg", alt: "Warm light falling across an Egyptian bedroom and a cat statue",
      text: "I turned a floor plan and an AI-assisted concept into a furnished 3D environment for a commission. A shaft of light across the bed picks out the canopy fabric and the silhouette of a cat statue."
    },
    {
      id: "rocket", title: "Model Rocket",
      field: "CAD · Product rendering",
      image: "renders/rocket.webp", alt: "Exploded render of the nose cone, body, and fin assembly of a model rocket",
      text: "The model separates into a nose cone, cylindrical body, and fin assembly. This exploded render places the three original STL parts along their common axis to show how they fit."
    },
    {
      id: "engine", title: "OpenGL 3D Engine",
      field: "Graphics programming · GLSL",
      image: "posters/phong-opengl.webp", alt: "A lit 3D rabbit rendered inside a graphics programming workspace",
      video: "phong-opengl", duration: "0:06", repo: "OpenGL3DEngine",
      text: "I wrote a GLSL shader for my OpenGL renderer to explore Phong lighting. Rotating a model makes it easier to see how the ambient, diffuse, and specular terms affect its surface."
    },
    {
      id: "face", title: "Facial Rigging",
      field: "Character modeling · Animation",
      image: "img/face-topology.jpg", alt: "Wireframe of a face with edge loops around the eyes and mouth",
      video: "face-rig", duration: "0:05",
      text: "I explored how the placement of edge loops around the eyes and mouth affects a stylized face in motion. The rig test shows the expressions on a shaded character."
    },
    {
      id: "terminal", title: "Terminal 3D Viewer",
      field: "Graphics programming · OpenGL",
      image: "posters/terminal-3d.webp", alt: "A 3D model drawn with light text characters on a dark terminal screen",
      video: "terminal-3d", duration: "0:07",
      text: "I built a terminal viewer that displays a rotating 3D model using rows of text characters. The experiment tests how much of the original shape survives at the resolution of a terminal grid."
    },
    {
      id: "linie", title: "Linie",
      field: "Character art · Anime shading",
      image: "img/linie.jpg", alt: "A softly lit, anime-shaded character under a golden sky",
      text: "A fan-art study of Linie from Frieren. I modeled the character in Blender, painted the textures in Substance Painter, and composited the final image in Shoost."
    },
    {
      id: "kiwi", title: "Leopard Kiwi",
      field: "Character art · Stylized lighting",
      image: "img/leopard-kiwi.jpg", alt: "A stylized character in a green jacket under vivid neon lights",
      text: "A character lighting study in saturated yellow, pink, and green. The high camera angle places the character’s face against the brightest part of the background."
    },
    {
      id: "momo", title: "Chiyoda Momo",
      field: "Character art · Blender",
      image: "posters/chiyomomo.webp", alt: "A full-length rendered model of Chiyoda Momo",
      video: "chiyomomo", duration: "0:13",
      text: "A fan model of Chiyoda Momo from The Demon Girl Next Door. I built the character in Blender, textured the model in Substance Painter, and rendered this motion test in MikuMikuDance."
    }
  ],
  electronics: [
    {
      id: "tesla", title: "Tesla Coil",
      field: "High-voltage electronics",
      image: "img/tesla-coil.jpg", alt: "Violet arcs branching out from the top of a copper Tesla coil",
      video: "tesla-coil", duration: "0:07",
      text: "I built a Tesla coil to explore high-frequency, high-voltage electronics. In this short test, the discharge branches out from the top terminal and changes direction from frame to frame."
    },
    {
      id: "toetrack", title: "ToeTrack",
      field: "Wearable sensors · Motion capture",
      image: "img/toetrack.jpg", alt: "A wearable set of toe sensors wired to a small battery and controller",
      video: "toetrack", duration: "0:06",
      text: "I put together a wearable prototype to capture individual toe movements. The clip shows those small changes in position driving a digital foot in Blender."
    },
    {
      id: "lichtenberg", title: "Lichtenberg Figures",
      field: "Electrical discharge · Material study",
      image: "img/lichtenberg.jpg", alt: "Dark, tree-like electrical discharge patterns spreading across wood",
      text: "This study captures the branching patterns left by an electrical discharge on wood. The widest paths split repeatedly into finer branches at the edges."
    }
  ],
};

const internships = [
  {
    id: "ecl", title: "Body Tracking in XR",
    organization: "Empathic Computing Lab (ECL)", role: "XR intern",
    summary: "I used body tracking to animate particle effects around people in real time.",
    field: "Empathic Computing Lab · Real-time VFX",
    image: "posters/ecl-demo.webp", alt: "Glowing particles tracing the outline of a digital figure",
    video: "ecl-demo", duration: "0:15",
    text: "During my internship at the Empathic Computing Lab, I worked on visualizing physical and emotional states in XR. I used body tracking to position and animate particle effects around a person in real time."
  },
  {
    id: "ive", title: "VR Vision Simulator",
    organization: "Interactive and Virtual Environments (IVE)", role: "XR intern",
    summary: "I helped simulate central vision loss in VR so visitors could try everyday tasks with impaired vision.",
    field: "IVE · Immersive storytelling",
    image: "posters/ive-trailer.webp", alt: "Virtual hands handling an illustrated book in a study",
    video: "ive-trailer", duration: "0:38",
    text: "At the Australian Research Centre for Interactive and Virtual Environments, I worked on an XR experience about age-related macular degeneration. Visitors explore a study, pick up objects, and see how changes in central vision affect familiar tasks."
  },
  {
    id: "lnt", title: "Fatigue & Attention in VR",
    organization: "Liberty Neurotech", role: "Intern",
    summary: "I designed a fatigue detection helmet concept and built VR scenarios to study attention.",
    field: "Liberty Neurotech · Product design",
    image: "img/lnt-helmet.jpg", alt: "Exploded product render of a helmet and its inner support structure",
    video: "lnt-heightsim", duration: "0:28",
    text: "At Liberty Neurotech, I designed a helmet concept for fatigue detection and developed VR scenarios to study attention and awareness. The clip shows a height simulation in which the participant follows a target on a narrow beam."
  },
];
