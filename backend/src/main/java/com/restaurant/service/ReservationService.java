package com.restaurant.service;

import com.restaurant.config.DataInitializer;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.model.Reservation;
import com.restaurant.repository.ReservationRepository;
import com.restaurant.repository.TableRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final TableRepository tableRepository;
    private final DataInitializer dataInitializer;

    public ReservationService(ReservationRepository reservationRepository,
                              TableRepository tableRepository,
                              DataInitializer dataInitializer) {
        this.reservationRepository = reservationRepository;
        this.tableRepository = tableRepository;
        this.dataInitializer = dataInitializer;
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public List<Reservation> createReservation(ReservationRequest request) {
        var ids = request.resolvedTableIds();
        if (ids.isEmpty()) {
            throw new IllegalArgumentException("At least one table ID is required");
        }

        var tables = ids.stream()
                .map(id -> tableRepository.findById(id)
                        .orElseThrow(() -> new IllegalArgumentException("Table not found: " + id)))
                .toList();

        int totalCapacity = tables.stream()
                .mapToInt(table -> table.getCapacity())
                .sum();
        if (request.partySize() > totalCapacity) {
            throw new IllegalArgumentException(
                    "Party size %d exceeds selected seating capacity %d".formatted(
                            request.partySize(),
                            totalCapacity
                    )
            );
        }

        var endTime = request.startTime().plusMinutes(request.duration());
        var reservations = new ArrayList<Reservation>();

        for (var table : tables) {
            var overlaps = reservationRepository.findOverlapping(
                    table.getId(),
                    request.date(),
                    request.startTime(),
                    endTime
            );
            if (!overlaps.isEmpty()) {
                throw new IllegalStateException("Table is already reserved for this time slot");
            }

            reservations.add(new Reservation(
                    table.getId(),
                    request.date(),
                    request.startTime(),
                    endTime,
                    request.partySize(),
                    request.guestName()
            ));
        }

        return reservationRepository.saveAll(reservations);
    }

    public List<Reservation> getReservationsByDate(LocalDate date) {
        return reservationRepository.findByDate(date);
    }

    public void cancelReservation(Long reservationId) {
        var reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found: " + reservationId));
        reservationRepository.delete(reservation);
    }

    public void resetReservations() {
        dataInitializer.resetReservations();
    }
}
