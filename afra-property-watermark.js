// Encode the mark into the uploaded pixels so thumbnails and galleries share it.
window.afraWatermarkPropertyPhoto = async function (file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('آماده‌سازی عکس ممکن نشد.');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const unit = Math.min(canvas.width, canvas.height);
    ctx.font = '600 ' + Math.max(1, Math.round(unit * 0.045)) + 'px sans-serif';
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillText('Afra Safar', unit * 0.035, canvas.height - unit * 0.035);
    const encode = (type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));
    let blob = await encode(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', 0.91);
    if (!blob || blob.size > 8 * 1024 * 1024) blob = await encode('image/webp', 0.76);
    if (!blob || blob.size > 8 * 1024 * 1024) throw new Error('حجم عکس پس از افزودن واترمارک بیشتر از حد مجاز است.');
    const ext = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[blob.type];
    return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.' + ext, {type:blob.type});
  } finally { URL.revokeObjectURL(url); }
};
