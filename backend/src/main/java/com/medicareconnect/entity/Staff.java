// Stores information about staff members, including their department, designation, and active status. 
// The login role is stored in the User entity.

package com.medicareconnect.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "staff")
public class Staff {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(optional = false)
    @JoinColumn(
        name = "user_id",
        unique = true,
        nullable = false
    )
    public User user;

    public String department;

    public String designation;

    public boolean active = true;

    public Staff() {
    }
}
