package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.Profile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProfileRepository extends JpaRepository<Profile, UUID> {

    Optional<Profile> findByUserId(UUID userId);

    List<Profile> findByPublishedTrue();

    List<Profile> findByPublishedTrueAndCityContainingIgnoreCase(String city);

    @Query(value = """
            SELECT p.*
            FROM profiles p
            WHERE p.is_published = TRUE
              AND p.location IS NOT NULL
              AND ST_DWithin(
                    p.location,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
                    :radiusMeters
                  )
            ORDER BY ST_Distance(
                    p.location,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography
                  ) ASC
            """, nativeQuery = true)
    List<Profile> findPublishedWithinRadius(
            @Param("latitude") double latitude,
            @Param("longitude") double longitude,
            @Param("radiusMeters") double radiusMeters
    );
}
