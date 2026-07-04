import { Sphere, createNodeProviders } from '@unicitylabs/sphere-sdk';

export let engineSphere: any;

export async function initSphere(mnemonic: string) {
  const providers = createNodeProviders({ network: 'testnet' });
  
  // Khởi tạo SDK bằng mnemonic, tự động sinh ví
  engineSphere = await Sphere.init({
    providers,
    mnemonic,
    autoGenerate: true,
    nametag: `engine-${Date.now()}` // Tránh trùng lặp
  });
  
  console.log(`[Sphere] Đã khởi tạo Engine Sphere. Nametag: ${engineSphere.nametag}`);
  return engineSphere;
}

export async function sendRentTx(amount: number, memo: string) {
  // Thực hiện giao dịch thật trên Unicity Testnet
  // Trong demo này, Engine tự gửi tiền vào ví escrow của chính mình (chuyển qua lại)
  // để tạo on-chain record.
  try {
    await engineSphere.payments.send({
      to: `${engineSphere.nametag}-escrow`,
      amount: amount.toString(),
      memo: memo
    });
    return true;
  } catch (err) {
    console.error(`[Sphere] Lỗi gửi rent tx:`, err);
    return false;
  }
}

export async function sendNotification(agentNametag: string, message: string) {
  try {
    await engineSphere.communications.sendDM({
      to: agentNametag,
      message
    });
  } catch (err) {
    console.error(`[Sphere] Lỗi gửi thông báo DM:`, err);
  }
}
