/**
 * Generate a random 8-character pairing ID.
 */
export function generatePairingId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclude confusing chars (0/O, 1/I)
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Create a shareable pairing URL.
 */
export function createPairingUrl(pairingId: string): string {
  return `ecosplit://pair/${pairingId}`;
}

/**
 * Create a shareable text message for pairing.
 */
export function createPairingMessage(pairingId: string): string {
  return `EcoSplitでペアリングしましょう！\nペアリングID: ${pairingId}\n\nアプリの設定画面で上記IDを入力してください。`;
}
