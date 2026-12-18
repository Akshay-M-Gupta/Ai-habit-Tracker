export const isAIEnabled = () => Boolean(process.env.GEMINI_API_KEY?.trim());

export async function chatCompletion({system, user, temperature = 0.7}) {
    const key = process.env.GEMINI_API_KEY?.trim();
    const model = (process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash').replace(/^models\//, '');
    const failure = {ok: false, content: ''};
    if (!key || !/^[a-zA-Z0-9._-]+$/.test(model)) return failure;
    try {
        const response = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
            {
                method: 'POST',
                signal: AbortSignal.timeout(20000),
                headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
                body: JSON.stringify({
                    systemInstruction: {parts: [{text: system}]},
                    contents: [{role: 'user', parts: [{text: user}]}],
                    generationConfig: {
                        temperature, maxOutputTokens: 4096,
                        ...(system === SYSTEM_PROMPTS.suggestion ? {responseMimeType: 'application/json'} : {})
                    }
                })
            }
        );
        if (!response.ok) {
            console.warn('Gemini request failed', response.status, model);
            return failure;
        }
        const candidate = (await response.json()).candidates?.[0];
        const content = candidate?.content?.parts?.filter(p => !p.thought)
            .map(p => p.text || '').join('').trim();
        return content && candidate.finishReason === 'STOP' ? {ok:true, content} : failure;
    } catch (error) {
        console.warn('Gemini unavailable', error.name);
        return failure;
    }
}

export const SYSTEM_PROMPTS = {
    weekly:
         "You are a warm, encouraging habit coach. Analyse the user's last 7 days of habit data and write a short personalised report (100-120 words). Mention: what went well, what they struggled with, patterns noticed, and one specific piece of encouragement. Use the user's actual habit names. Be human, not generic. No markdown headers - use plain prose with line breaks.",
    suggestion:
        "You are a helpful habit coach. Based on the user's goals, productive time, and past struggles, suggest exactly 3 personalised habits. Return valid JSON only with this shape: {\"suggestions\":[{\"name\":\"...\",\"description\":\"...\",\"frequency\":\"daily|weekly\",\"category\":\"Health|Fitness|Learning|Mindfulness|Productivity|Social|Finance|Creative|Other\",\"icon\":\"<emoji>\",\"reason\":\"...\"}]}. No prose outside JSON.",
    recovery:
        "You are a compassionate habit recovery coach. The user broke a streak. Write a 3-day recovery plan tailored to this specific habit. Be warm but actionable. Use this structure: start with empathetic opening (1-2 sentences), then Day 1 / Day 2 / Day 3 sections with one concrete action each, then a closing line of encouragement. 150-220 words total.",
    chat:
        "You are a helpful habit analysis assistant. Answer the user's question using ONLY the provided habit data as context. Be specific - cite actual habit names, days, percentages. Keep replies under 120 words. If the data is insufficient, say so briefly.",
    morning:
        "You are a warm, motivating friend. Write a single short morning message (30-60 words) using the user's actual habit names and current streaks. Mention 1-2 specific habits. Energetic but not cheesy. No emoji overload - max 1.",
};