import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('vehicle_meter_mapping')
@Index(['vehicleId', 'meterId'], { unique: true })
export class VehicleMeterMapping {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'vehicle_id', type: 'varchar', length: 100 })
  vehicleId: string;

  @Column({ name: 'meter_id', type: 'varchar', length: 100 })
  meterId: string;

  @Column({ name: 'facility_id', type: 'varchar', length: 100, nullable: true })
  facilityId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}