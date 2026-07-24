
class UserMap:
    def __init__(self):
        self.uids = []
        self.sids = []

    def is_user(self, uid=None, sid=None):
        if uid is not None:
            return uid in self.uids
        if sid is not None:
            return sid in self.sids
        raise ValueError('uid and sid must not both be None')

    def get_uid(self, sid):
        if sid is None:
            raise KeyError('SID must not be None')
        index = self.sids.index(sid)
        return self.uids[index]

    def get_sid(self, uid):
        if uid is None:
            raise KeyError('UID must not be None')
        index = self.uids.index(uid)
        return self.sids[index]

    def add_user(self, uid=None, sid=None):
        if uid is not None and self.is_user(uid):
            raise KeyError('Duplicate UID added:', uid)
        if sid is not None and sid in self.sids:
            raise KeyError('Duplicate SID added:', sid)
        self.uids.append(uid)
        self.sids.append(sid)

    def update_sid(self, uid, new_sid):
        if uid is None:
            raise KeyError('Null UID provided')
        if uid not in self.uids:
            raise KeyError('UID not found:', uid)

        index = self.uids.index(uid)

        if new_sid is not None and new_sid in self.sids:
            # new_sid already exists, check if it is for this uid
            index_sid = self.sids.index(new_sid)
            if index != index_sid:
                # Duplicate SID
                raise KeyError('Duplicate sid provided:', new_sid)

        self.sids[index] = new_sid

    def remove_user(self, uid=None, sid=None):
        try:
            if uid is not None:
                index = self.uids.index(uid)
            elif sid is not None:
                index = self.sids.index(sid)
            else:
                raise ValueError()
        except ValueError:
            raise KeyError('User not found: uid={uid}, sid={sid}'.format(uid=uid, sid=sid))

        self.uids.pop(index)
        self.sids.pop(index)
