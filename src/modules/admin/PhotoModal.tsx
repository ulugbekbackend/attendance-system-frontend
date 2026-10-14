import { useEffect, useState } from 'react'

import { errorText, fetchPhotoUrl } from '../../shared/api/client'
import { ErrorBox, Modal, Spinner } from '../../shared/ui/ui'

/** Himoyalangan biometrik rasm: token bilan yuklanadi, oyna yopilganda xotiradan o'chiriladi. */
export function PhotoModal({ path, title, onClose }: { path: string; title: string; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let objectUrl: string | null = null
    fetchPhotoUrl(path)
      .then((value) => {
        objectUrl = value
        setUrl(value)
      })
      .catch((e) => setError(errorText(e)))
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path])

  return (
    <Modal title={title} onClose={onClose}>
      {error ? (
        <ErrorBox>{error}</ErrorBox>
      ) : url ? (
        <img src={url} alt={title} className="mx-auto max-h-[70vh] rounded-xl" />
      ) : (
        <div className="py-10">
          <Spinner />
        </div>
      )}
    </Modal>
  )
}
