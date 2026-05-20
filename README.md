# Bugdroid Walking

Android Bugdroid (小綠人) 用 three.js 在網頁上走路的示範。
模型在 Blender 中透過 Blender MCP 建立並匯出為 GLB,動畫在 three.js 端以 pivot Group 重組關節後用程式驅動。

## 開發環境

### 方式 A：VS Code Dev Container（建議）

1. 安裝 VS Code + 「Dev Containers」擴充
2. 用 VS Code 開啟此資料夾
3. 命令面板 → `Dev Containers: Reopen in Container`
4. 容器啟動完成後會自動執行 `npm install`
5. 終端機執行 `npm run dev`,瀏覽器開啟 http://localhost:5173

### 方式 B：直接在 host 跑

```bash
npm install
npm run dev
```

## 專案結構

```
bugdroid/
├── .devcontainer/devcontainer.json   # Node 20 dev container
├── public/models/bugdroid.glb        # Blender 匯出的模型
├── src/main.js                       # three.js 場景 + 走路動畫
├── index.html                        # 入口 HTML
├── vite.config.js
├── package.json
├── android_bugdroid.blend            # 原始 Blender 檔
└── android_bugdroid.png              # 模型參考圖
```

## 修改模型後重新匯出

模型在 `android_bugdroid.blend`。在 Blender 中編輯後,可在 Blender Script Editor 執行：

```python
import bpy
bpy.ops.export_scene.gltf(
    filepath=r"<repo>/public/models/bugdroid.glb",
    export_format='GLB',
    export_yup=True,
    export_lights=False,
    export_cameras=False,
)
```

或透過 Blender MCP 直接呼叫。

## 動畫實作

四肢旋轉中心不在各 mesh 原點上,因此在 three.js 載入後,我們把每個四肢 mesh 移到一個位於關節點的 `THREE.Group` (pivot) 之下,再把 mesh 的 local position 設成相對於關節的偏移。動畫只需要旋轉 pivot 即可正確繞著關節擺動。

關節位置 (Y-up):
- 腿:`(±0.42, 0.725, 0)`
- 手臂:`(±1.30, 2.05, 0)`

走路動畫由 `PARAMS` (cadence, legSwing, armSwing, bobAmount) 控制,可在 `src/main.js` 中調整。
