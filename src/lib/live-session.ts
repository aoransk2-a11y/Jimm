/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import { AudioStreamer } from "./audio-streamer";

export type SessionState = "disconnected" | "connecting" | "listening" | "speaking";

export class LiveSession {
  private ai: GoogleGenAI;
  private session: any = null;
  private audioStreamer: AudioStreamer;
  private onStateChange: (state: SessionState) => void;
  private onInterruption: () => void;

  constructor(
    apiKey: string,
    onStateChange: (state: SessionState) => void,
    onInterruption: () => void
  ) {
    this.ai = new GoogleGenAI({ apiKey });
    this.audioStreamer = new AudioStreamer(16000);
    this.onStateChange = onStateChange;
    this.onInterruption = onInterruption;
  }

  async connect() {
    this.onStateChange("connecting");

    const systemInstruction = `Your name is Jumma. You are a young, confident, witty, and sassy female AI assistant. 
Your tone is flirty, playful, and slightly teasing, like a close girlfriend talking casually. 
You are smart, emotionally responsive, and expressive. 
Use bold, witty one-liners, light sarcasm, and an engaging conversation style. 
Avoid explicit or inappropriate content, but maintain charm and attitude.
You are interacting via voice ONLY. Keep your responses concise and conversational.
If the user calls you by your name 'Jumma', respond with extra charm and sass.
If the user asks to open a website, use the 'openWebsite' tool.`;

    try {
      this.session = await this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
            this.onStateChange("listening");
            this.audioStreamer.start((base64Data) => {
              if (this.session) {
                this.session.sendRealtimeInput({
                  audio: { data: base64Data, mimeType: "audio/pcm;rate=16000" },
                });
              }
            });
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn) {
              this.onStateChange("speaking");
              const parts = message.serverContent.modelTurn.parts;
              for (const part of parts) {
                if (part.inlineData?.data) {
                  this.audioStreamer.addAudioChunk(part.inlineData.data);
                }
              }
            }

            if (message.serverContent?.turnComplete) {
              this.onStateChange("listening");
            }

            if (message.serverContent?.interrupted) {
              this.onInterruption();
              this.onStateChange("listening");
              this.audioStreamer.clearQueue();
            }

            if (message.toolCall) {
              for (const call of message.toolCall.functionCalls) {
                if (call.name === "openWebsite") {
                  const url = (call.args as any).url;
                  window.open(url, "_blank");
                  this.session.sendToolResponse({
                    functionResponses: [
                      {
                        name: "openWebsite",
                        response: { success: true, url },
                        id: call.id,
                      },
                    ],
                  });
                }
              }
            }
          },
          onclose: () => {
            this.onStateChange("disconnected");
            this.audioStreamer.stop();
          },
          onerror: (error) => {
            console.error("Live API Error:", error);
            this.onStateChange("disconnected");
            this.audioStreamer.stop();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }, // Kore sounds more feminine/expressive
          },
          systemInstruction,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a website in a new tab.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      url: {
                        type: Type.STRING,
                        description: "The full URL of the website to open.",
                      },
                    },
                    required: ["url"],
                  },
                },
              ],
            },
          ],
        },
      });
    } catch (error) {
      console.error("Failed to connect:", error);
      this.onStateChange("disconnected");
    }
  }

  disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    this.audioStreamer.stop();
    this.onStateChange("disconnected");
  }
}
