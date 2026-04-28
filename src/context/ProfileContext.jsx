import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { getAllProfiles } from '../services/profileService';

const ProfileContext = createContext();

export const useProfiles = () => useContext(ProfileContext);

export const ProfileProvider = ({ children }) => {
  const { user } = useAuth();

  const [primaryProfile, setPrimaryProfile] = useState(null);
  const [familyMembers, setFamilyMembers]   = useState([]);
  const [emergencyContact, setEmergencyContact] = useState(null);
  const [activeProfileId, setActiveProfileId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProfiles = useCallback(async () => {
    if (!user?.id) {
      setPrimaryProfile(null);
      setFamilyMembers([]);
      setEmergencyContact(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { primaryProfile: primary, familyMembers: family, emergencyContact: emergency } =
        await getAllProfiles(user.id);

      setPrimaryProfile(primary);
      setFamilyMembers(family);
      setEmergencyContact(emergency);

      // Initialize activeProfileId from localStorage or default to primary
      const stored = localStorage.getItem(`activeProfileId_${user.id}`);
      const allIds = [primary?.id, ...family.map(f => f.id)].filter(Boolean);
      
      if (stored && allIds.includes(stored)) {
        setActiveProfileId(stored);
      } else if (primary?.id) {
        setActiveProfileId(primary.id);
        localStorage.setItem(`activeProfileId_${user.id}`, primary.id);
      }
    } catch (err) {
      console.error('[ProfileContext] loadProfiles error:', err);
      setError('Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const switchActiveProfile = (profileId) => {
    setActiveProfileId(profileId);
    if (user?.id) {
      localStorage.setItem(`activeProfileId_${user.id}`, profileId);
    }
  };

  const activeProfile = [primaryProfile, ...familyMembers].find(p => p?.id === activeProfileId) || primaryProfile;

  const allProfiles = [
    ...(primaryProfile ? [primaryProfile] : []),
    ...familyMembers,
  ];

  return (
    <ProfileContext.Provider
      value={{
        primaryProfile,
        familyMembers,
        emergencyContact,
        activeProfile,
        activeProfileId,
        allProfiles,
        loading,
        error,
        loadProfiles,         // call after adding/editing to refresh
        switchActiveProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};
