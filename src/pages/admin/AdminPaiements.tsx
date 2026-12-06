/**
 * AdminPaiements — /admin/paiements : le suivi de tout l'argent reçu (achats d'étincelles), dans le compte admin.
 */
import React from 'react';
import { Wallet } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import PaiementsAdmin from '../../components/admin/PaiementsAdmin';

const AdminPaiements: React.FC = () => (
  <AdminLayout>
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px' }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Wallet size={22} /> Paiements
      </h2>
      <PaiementsAdmin />
    </div>
  </AdminLayout>
);

export default AdminPaiements;
