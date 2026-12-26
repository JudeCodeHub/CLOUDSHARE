// The hidden field that opens the window to choose a profile picture
export function PictureInput({ inputRef, onSelect }) {
  const handleChange = (e) => {
    const [file] = e.target.files;
    // Reset so picking the same picture again still fires onChange
    e.target.value = "";
    if (file) onSelect(file);
  };

  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      ref={inputRef}
      onChange={handleChange}
      className="hidden"
    />
  );
}
