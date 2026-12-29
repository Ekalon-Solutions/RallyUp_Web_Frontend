import { OwnerOnly } from "@/components/owner/whatsapp/owner-only"
import { SafetyView } from "@/components/owner/whatsapp/safety-view"

export default function WhatsAppSafetyPage() {
  return <OwnerOnly denied="Only the System Owner can view the Safety Audit Log."><SafetyView /></OwnerOnly>
}
