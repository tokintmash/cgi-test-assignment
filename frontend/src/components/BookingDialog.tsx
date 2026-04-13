import { useState, type FormEvent } from 'react'
import type { RestaurantTable, SearchRequest, TableCombination } from '../types'
import { featureLabel } from '../utils/featureLabels'
import '../styles/BookingDialog.css'

interface BookingDialogProps {
  isOpen: boolean
  table: RestaurantTable | null
  combination: TableCombination | null
  criteria: SearchRequest
  isSubmitting: boolean
  errorMessage: string | null
  successMessage: string | null
  onClose: () => void
  onConfirm: (payload: { guestName: string; duration: number }) => void
}

export function BookingDialog({
  isOpen,
  table,
  combination,
  criteria,
  isSubmitting,
  errorMessage,
  successMessage,
  onClose,
  onConfirm,
}: BookingDialogProps) {
  const [guestName, setGuestName] = useState('')
  const [duration, setDuration] = useState(criteria.duration)

  if (!isOpen || (!table && !combination)) {
    return null
  }

  const seatCapacity = combination ? combination.combinedCapacity : (table?.capacity ?? 0)
  const isOverCapacity = criteria.partySize > seatCapacity

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isOverCapacity) {
      return
    }
    onConfirm({
      guestName: guestName.trim(),
      duration,
    })
  }

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <section
        className="booking-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={combination ? `Book ${combination.tableName1} + ${combination.tableName2}` : `Book ${table?.name}`}
        onClick={(event) => event.stopPropagation()}
      >
        {successMessage ? (
          <>
            <h2>Booking confirmed</h2>
            <p className="dialog-success">{successMessage}</p>
            <div className="dialog-actions">
              <button type="button" className="primary-button" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Confirm booking</h2>
            {combination ? (
              <>
                <p>
                  {combination.tableName1} + {combination.tableName2} in {combination.zone} · Combined seats {combination.combinedCapacity}
                </p>
                <p>
                  {criteria.date} at {criteria.startTime} · Party of {criteria.partySize}
                </p>
                <p className="dialog-features">
                  {combination.combinedFeatures.length > 0
                    ? combination.combinedFeatures.map((feature) => featureLabel(feature)).join(' • ')
                    : 'No special features'}
                </p>
              </>
            ) : table ? (
              <>
                <p>
                  {table.name} in {table.zone} · Seats {table.capacity}
                </p>
                <p>
                  {criteria.date} at {criteria.startTime} · Party of {criteria.partySize}
                </p>
                <p className="dialog-features">
                  {table.features.length > 0
                    ? table.features.map((feature) => featureLabel(feature)).join(' • ')
                    : 'No special features'}
                </p>
              </>
            ) : null}

            {isOverCapacity && (
              <p className="dialog-warning" role="alert">
                Party of {criteria.partySize} exceeds the selected seating capacity of {seatCapacity}. Please choose a larger table.
              </p>
            )}

            <form onSubmit={handleSubmit} className="booking-form">
              <label>
                Guest name
                <input
                  type="text"
                  value={guestName}
                  onChange={(event) => setGuestName(event.target.value)}
                  placeholder="Guest name"
                  required
                  minLength={2}
                />
              </label>

              <label>
                Duration (minutes)
                <input
                  type="number"
                  min={30}
                  step={30}
                  value={duration}
                  onChange={(event) => setDuration(Number.parseInt(event.target.value, 10) || 30)}
                  required
                />
              </label>

              {errorMessage && <p className="dialog-error">{errorMessage}</p>}

              <div className="dialog-actions">
                <button type="button" className="ghost-button" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={isSubmitting || isOverCapacity}>
                  {isSubmitting ? 'Booking...' : 'Confirm reservation'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  )
}
