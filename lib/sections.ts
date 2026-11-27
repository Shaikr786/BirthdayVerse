export const birthdaySections = [
  { id: "celebration", title: "Make a Wish", description: "A birthday cake, a candle and a wish made just for you." },
  { id: "grand-entrance", title: "Birthday Message", description: "A personal birthday message, just for them." },
  { id: "balloon-surprises", title: "Balloon Surprises", description: "Pop each balloon to reveal a personal message." },
  { id: "memory-museum", title: "Your Memories", description: "Photos, videos and moments revealed one by one." },
  { id: "letters", title: "A Letter for You", description: "Open a heartfelt message written just for you." },
  { id: "personal-games", title: "A Little Game", description: "Play with the memories and see what is tucked behind them." },
  { id: "final-surprise", title: "One Last Surprise", description: "A final gift and a birthday wish to keep close." }
] as const;

export type BirthdaySectionId = typeof birthdaySections[number]["id"];
