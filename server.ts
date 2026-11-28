import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('伺服器尚未設定 GEMINI_API_KEY，無法執行檢核服務。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function resolveImageToInlineData(
  imageInput: string
): Promise<{ data: string; mimeType: string } | null> {
  if (!imageInput || typeof imageInput !== 'string') return null;

  if (imageInput.startsWith('data:image/')) {
    const match = imageInput.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1], data: match[2] };
  }

  if (imageInput.startsWith('/src/assets/images/')) {
    const safeName = path.basename(imageInput);
    const resolved = path.resolve(process.cwd(), 'src', 'assets', 'images', safeName);
    try {
      const buf = await fs.readFile(resolved);
      const ext = path.extname(safeName).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return { mimeType, data: buf.toString('base64') };
    } catch {
      return null;
    }
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'surface-7201-scene-workbench' });
  });

  app.post('/api/audit-shot', async (req, res) => {
    try {
      const { zoneCode, zoneName, shotLabel, scalePreset, checklistContext, imageUrl } = req.body ?? {};
      if (!zoneCode || !imageUrl) {
        res.status(400).json({ error: '缺少區域名稱或待檢核圖片。' });
        return;
      }

      const inlineImage = await resolveImageToInlineData(imageUrl);
      if (!inlineImage) {
        res.status(400).json({ error: '無法讀取圖片內容，請確認為有效圖片檔案。' });
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = `你是《第7201面》場景製圖專案的藝術總監與品管檢核員。
請嚴格依照 C 清單 8 項標準審查這張場景圖，並以標準繁體中文（不可使用粵語口語或表情符號）輸出 JSON 結果。
特別注意：
1. 若畫面出現任何清晰可讀的英文字母、單字、標語、招牌字（例如 CAUTION、EXIT、文字海報），項次 c5（無可讀文字、無人物、無血腥噴濺與器官細節）必須判定為 false 並明確指出位置。
2. 評估精緻低模 PS2/GameCube 質感、低飽和暗調、燈光色溫、門型接口與四面牆層次是否符合該區規格。`;

      const promptText = `待檢核區域：${zoneCode} ${zoneName ?? ''}
鏡頭類型：${shotLabel ?? '主景'}
擴版規模：${scalePreset ?? 'F0'}
該區規格摘要：
${String(checklistContext ?? '').slice(0, 2500)}

請針對下列 8 項 ID 逐一給出 passed (boolean) 與簡明具體的 note（15–45 字繁體中文）：
- c1: 接口對得上（門型、0.95×2.1 m 比例、門後可見物與光向）
- c2: 四面牆具備明確材質與圖案層次，非單調混凝土
- c3: 道具分類齊全、位置合理、生活痕密度達標
- c4: 燈光來源、色溫、補光方向與霧濃度（0.045–0.065）合規
- c5: 無可讀文字、無人物、無血腥噴濺與器官細節
- c6: 配色符合該層配色表且未破壞全局風格鎖
- c7: 透視（眼高 1.7 m、16:9、66–76 度）與接觸陰影合理
- c8: 與前後區域的痕跡、色調與材質口徑一致`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: inlineImage },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallPass: { type: Type.BOOLEAN },
              summary: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    passed: { type: Type.BOOLEAN },
                    note: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '檢核過程發生未預期錯誤。';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
