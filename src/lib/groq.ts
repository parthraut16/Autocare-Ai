// Helper for calling Groq AI Cloud API (Llama models)

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const groqApiKey = import.meta.env.VITE_GROQ_API_KEY;

export const isGroqConfigured = !!(
  groqApiKey &&
  groqApiKey.startsWith('gsk_') &&
  groqApiKey !== 'gsk_dummy_groq_api_key_for_development'
);

// Formats file to base64 string
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = reader.result as string;
      // Strip metadata prefix if required (Groq expects full data URL or stripped, we'll provide the data URL format)
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};

// Generic chat completions call
export async function queryGroqChat(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  jsonMode: boolean = false
) {
  if (!isGroqConfigured) {
    console.warn('Groq API Key is not set. Using mock intelligence.');
    return getMockChatResponse(messages);
  }

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-specdec',
        messages: messages,
        temperature: 0.3,
        response_format: jsonMode ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Failed to query Groq');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Groq API request failed, falling back to mock:', error);
    return getMockChatResponse(messages);
  }
}

// Vision image analysis call
export async function analyzeImageWithGroq(
  base64Image: string,
  prompt: string,
  jsonMode: boolean = false
) {
  if (!isGroqConfigured) {
    console.warn('Groq API Key is not set. Using mock vision parser.');
    return getMockVisionResponse(prompt, base64Image);
  }

  try {
    // Send base64 image inline
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.2-11b-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: base64Image,
                },
              },
            ],
          },
        ],
        temperature: 0.1,
        response_format: jsonMode ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Failed to analyze image with Groq Vision');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Groq Vision API failed, falling back to mock:', error);
    return getMockVisionResponse(prompt, base64Image);
  }
}

// --- MOCK LOGIC FOR SHOWCASE MODE ---

function getMockChatResponse(messages: Array<{ role: string; content: string }>): string {
  const lastMessage = messages[messages.length - 1].content.toLowerCase();

  // Handle reminder setup queries or checklists
  if (lastMessage.includes('checklist') || lastMessage.includes('routine') || lastMessage.includes('maintenance checklist')) {
    return `### AI-Generated Maintenance Checklist

Here is a recommended checklist based on your vehicle request:
1. **Engine Oil & Filter**: Inspect levels. Change every 8,000 - 10,000 km or 6 months.
2. **Brake System**: Check pad thickness and brake fluid reservoir level. Replace pads if below 3mm.
3. **Tire Rotations & Pressure**: Check PSI values (typically 32-35 PSI). Rotate tires every 10,000 km for even wear.
4. **Air Filters**: Examine cabin and engine air filters. Replace if clogged with dust/debris.
5. **Fluid Checks**: Top up windshield washer, engine coolant, and power steering fluids.
6. **Battery Health**: Clean terminals of corrosion and test voltage (should read ~12.6V when engine is off).

*Tip: Regular inspections prevent costly breakdowns and maintain vehicle resale value.*`;
  }

  if (lastMessage.includes('predict') || lastMessage.includes('upcoming') || lastMessage.includes('forecast')) {
    return JSON.stringify({
      predictions: [
        { item: 'Engine Oil Change', dueInKm: 1200, reason: 'Based on 8,000 km interval since last recorded log.' },
        { item: 'Brake Pads Inspection', dueInKm: 4500, reason: 'Typical pad lifespan; 40,000 km since last inspection.' },
        { item: 'Tire Replacement', dueInKm: 12500, reason: 'Tire wear patterns indicate replacement in next 6-12 months.' }
      ]
    });
  }

  // General assistant replies
  return `Hello! As your AutoCare AI assistant, I'm here to help maintain your vehicle. 

I can explain warning lights, predict upcoming servicing tasks, analyze invoices, or help you debug car sounds. 

What symptom, issue, or question do you have today? (e.g. "What does a squeaking sound when braking mean?")`;
}

function getMockVisionResponse(prompt: string, _base64Image: string): string {
  const lowerPrompt = prompt.toLowerCase();

  // 1. Warning light prompt check
  if (lowerPrompt.includes('warning') || lowerPrompt.includes('dashboard') || lowerPrompt.includes('light')) {
    return JSON.stringify({
      lightName: "Check Engine Light (MIL)",
      severity: "Medium",
      explanation: "The Check Engine Light indicates a malfunction detected in the engine control unit, emissions systems, or sensors. Frequently caused by a faulty oxygen sensor, loose gas cap, worn spark plugs, or catalytic converter issues.",
      recommendedActions: [
        "Check if your gas cap is tight and fully clicked.",
        "Avoid heavy load driving or high speeds.",
        "Scan the vehicle using an OBD-II scanner to extract the exact fault codes (P0xxx).",
        "Schedule an inspection at a service center soon."
      ],
      prefillDescription: "Check Engine Warning Light illuminated. Requires OBD-II scan code diagnosis."
    });
  }

  // 2. Invoice prompt check
  if (lowerPrompt.includes('invoice') || lowerPrompt.includes('receipt') || lowerPrompt.includes('bill')) {
    return JSON.stringify({
      providerName: "Precision Auto Care & Lube",
      serviceDate: new Date().toISOString().split('T')[0],
      odometer: 45280,
      totalCost: 189.50,
      extractedServices: [
        { type: "Maintenance", description: "Full synthetic oil change & premium oil filter replacement", cost: 89.50 },
        { type: "Inspection", description: "Multi-point safety inspection & fluid top-off", cost: 40.00 },
        { type: "Tuning", description: "Engine air filter and cabin microfilter replacement", cost: 60.00 }
      ]
    });
  }

  // 3. Odometer prompt check
  if (lowerPrompt.includes('odometer') || lowerPrompt.includes('mileage') || lowerPrompt.includes('reading')) {
    return JSON.stringify({
      odometer: 48675,
      confidence: 0.98,
      explanation: "Odometer reading identified clearly from display."
    });
  }

  // Generic backup JSON
  return JSON.stringify({
    detectedText: "Sample extracted dashboard / document info",
    notes: "Groq Vision fallback mode. Key not configured."
  });
}
