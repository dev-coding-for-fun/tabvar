import { useState } from "react";
import { Button, Checkbox, Space, Text } from "@mantine/core";
import {
  DISCLAIMER_ACKNOWLEDGEMENT_LABEL,
  DISCLAIMER_MESSAGE,
  DISCLAIMER_TITLE,
  DisclaimerAcknowledgementProvider,
  GUEST_DISCLAIMER_ACK_KEY,
  useDisclaimerAcknowledgement,
} from "~/contexts/DisclaimerContext";

export {
  DISCLAIMER_ACKNOWLEDGEMENT_LABEL,
  DISCLAIMER_MESSAGE,
  DISCLAIMER_TITLE,
  DisclaimerAcknowledgementProvider,
  GUEST_DISCLAIMER_ACK_KEY,
  useDisclaimerAcknowledgement,
};

interface DisclaimerAcknowledgementFormProps {
  buttonLabel?: string;
  onAcknowledged?: () => void;
}

export function DisclaimerMessage() {
  return <Text>{DISCLAIMER_MESSAGE}</Text>;
}

export function DisclaimerAcknowledgementForm({
  buttonLabel = "Acknowledge & Hide",
  onAcknowledged,
}: DisclaimerAcknowledgementFormProps) {
  const { acknowledge, error, isAcknowledging } = useDisclaimerAcknowledgement();
  const [hasReadDisclaimer, setHasReadDisclaimer] = useState(false);

  const handleAcknowledge = async () => {
    if (!hasReadDisclaimer) {
      return;
    }

    const didAcknowledge = await acknowledge();
    if (didAcknowledge) {
      onAcknowledged?.();
    }
  };

  return (
    <>
      <Space h="md" />
      <Checkbox
        checked={hasReadDisclaimer}
        onChange={(event) => setHasReadDisclaimer(event.currentTarget.checked)}
        label={DISCLAIMER_ACKNOWLEDGEMENT_LABEL}
      />
      <Space h="sm" />
      <Button
        onClick={handleAcknowledge}
        variant="outline"
        color="red"
        size="xs"
        disabled={!hasReadDisclaimer}
        loading={isAcknowledging}
      >
        {buttonLabel}
      </Button>
      {error && (
        <Text c="red" size="sm" mt="xs">
          Error: {error}
        </Text>
      )}
    </>
  );
}
