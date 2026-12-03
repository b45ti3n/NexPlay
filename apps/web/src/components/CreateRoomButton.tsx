type CreateRoomButtonProps = {
  disabled?: boolean;
  isLoading?: boolean;
  onClick: () => void;
};

export function CreateRoomButton({
  disabled = false,
  isLoading = false,
  onClick,
}: CreateRoomButtonProps) {
  return (
    <button
      className="create-room-button"
      disabled={disabled || isLoading}
      onClick={onClick}
      type="button"
    >
      {isLoading ? "Création du salon…" : "Créer un salon"}
    </button>
  );
}
