import React, { createContext, useCallback, useContext, useState } from 'react';

interface AddReminderContextType {
    isAddingReminder: boolean;
    openAddSheet: () => void;
    closeAddSheet: () => void;
}

const AddReminderContext = createContext<AddReminderContextType | undefined>(undefined);

export function AddReminderProvider({ children }: { children: React.ReactNode }) {
    const [isAddingReminder, setIsAddingReminder] = useState(false);

    const openAddSheet = useCallback(() => {
        setIsAddingReminder(true);
    }, []);

    const closeAddSheet = useCallback(() => {
        setIsAddingReminder(false);
    }, []);

    return (
        <AddReminderContext.Provider
            value={{
                isAddingReminder,
                openAddSheet,
                closeAddSheet,
            }}
        >
            {children}
        </AddReminderContext.Provider>
    );
}

export function useAddReminder() {
    const context = useContext(AddReminderContext);
    if (context === undefined) {
        throw new Error('useAddReminder must be used within an AddReminderProvider');
    }
    return context;
}
